# ECU-CH-EPB Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-epb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-epb.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-EPB` is the ASIL-D parking-brake supervision and dual-rear-caliper drive function hosted in a **hardware-isolated ASIL-D partition of `ZCU-RL`** (gates `G2+G4`). It receives driver park-switch, auto-hold and post-crash standstill hold requests over E2E-protected CAN FD, drives two independent rear motor-on-caliper H-bridges with motor-current and position feedback, infers clamp force from motor current through a temperature/ageing compensated model, and holds the clamps mechanically without current via a self-locking spindle. Release is interlocked to driver intent, service-brake availability, drive torque and an authenticated workshop safing state.

**Working concept in one sentence:** validate park/hold request and standstill -> drive dual rear caliper motors to target current-derived clamp -> verify holding force margin on the regulated 20 % gradient -> latch self-locking spindle and supervise independent `PWR-LV-CRITICAL` hold supply -> on clamp loss, supply loss or partition FFI violation re-apply or request `ECU-CH-BBW` hold and warn the driver.

Regulatory anchor: UN R13-H Annex 3 requires the parking brake to hold the vehicle stationary on a **20 % up and down gradient**, and UN R13-H 02 (EU 2026/502) adds an ETBS energy-reserve ladder (8 full applications then 9th secondary, red warning, acoustic signal no later than 60 s, low-energy emergency function to <= 20 km/h within 60 s) that makes EPB the final standstill hold after low-energy deceleration ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26). Production reality: motor-on-caliper EPBs mostly have **no clamp-load sensor**; clamp is inferred from motor current and cold grease raises gear friction enough to cut inferred clamp by about **30 % at -25 C** with no sensor fault ([EPB clamp-force worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26).

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-EPB` — Electronic Parking Brake ECU | Master catalogue §3 `USER-20` |
| Host | `ZCU-RL` hardware-isolated ASIL-D partition; dual caliper H-bridge power stage on independent `PWR-LV-CRITICAL` CRIT-2 feed; no HPC or comfort task in the clamp loop | Master catalogue §3; D2 `G2+G4`; [web-evidence G4](../web-evidence/02-chassis-braking-dynamics.md) |
| SoC class | S32K3-class 32-bit safety MCU with lockstep core, Memory Protection Unit (MPU), hardware safety monitor and HSM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS with timing protection and MPU-backed ASIL-D partition, COM/CAN FD, LIN for local caliper/switch I/F, E2E Profile 5 (park request, clamp status) and Profile 4 (VDC/EDS safety status), Dem/Dcm, FiM, NvM, WdgM, Csm/SecOC | Protocol §2; [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D *(illustrative pending OEM HARA)*; item-level reference PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 %; coexistence with QM zonal tasks permitted **only** with MPU/timing/communication FFI evidence | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-6:2018 7.4.8–7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26 |
| FTTI / cycle | **Hazard-derived** FTTI, not a blanket 100 ms: loss-of-hold rollback on 20 % gradient and unintended-release hazards derive FDTI/FRTI from grade, vehicle mass and caliper release dynamics *(illustrative 100–300 ms for supervision; mechanical self-lock retains clamp without power)*; 10 ms EPB control cycle, 5 ms VDC safety status *(illustrative)* | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26 |
| Power envelope | 12 V nominal LV supply; 9–16 V full performance *(assumption)*; cold-crank dip to 6 V *(illustrative)*; dual rear motor peak 20–30 A each during apply *(illustrative)*; independent `PWR-LV-CRITICAL` CRIT-2 hold supply; one eFuse trip shall not remove both primary `BBW` and EPB hold | `REQ-CH-ENV-002`, `REQ-CH-ENV-003`; ISO 16750 / LV 124 qualification target |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; -40 to +85 C operating ambient; current-to-clamp model must cover cold grease at -25 C where ~30 % clamp loss occurs at unchanged current cut-off ([worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26) | `REQ-CH-ENV-004`, [web-evidence G5](../web-evidence/02-chassis-braking-dynamics.md) |
| Compute / memory budget | ~10–15 % CPU in isolated partition, 256–512 KB Flash, 64–128 KB RAM, 16 KB NvM clamp-map calibration + DTC freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): EPB hold after UN R13-H 02 low-energy emergency stop and regen-unavailable standstill; `VAR-PSUV-001`: ADS/MRM post-stop hold on SecOC command; `VAR-CVAN-001`: heavy derivative with trailer grade-hold margin *(assumption)*; in integrated BBW variants EPB control may be packaged inside the brake module while retaining `ECU-CH-EPB` IDs and `Implements` traces | `REQ-CH-VAR-001..004`; [web-evidence G1](../web-evidence/02-chassis-braking-dynamics.md) |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-EPB` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, hazard-derived FTTI, fail-safe clamp actuator loop | **PASS — binding for partition** | No Ethernet/HPC/ZCU QM task in hold or release loop |
| `G2` | Regional rear I/O, dual caliper motors, local power switching | **PASS — hosting gate** | Host in `ZCU-RL` with local high-current rear H-bridges |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration | Delegated | `ECU-CH-VDC` and `ECU-CH-BBW` provide vehicle intent; EPB executes |
| `G4` | Safety redundancy / ASIL-D coexistence with QM zonal tasks | **PASS — conditional** | MPU-backed hardware isolation, FFI evidence per ISO 26262-6/-9, independent CRIT-2 hold rail |
| `G5` | Certified legacy algorithm or integrated brake packaging | Conditional | May merge into BBW/EBCM controller only with signed coding and retained DTC ownership |

```mermaid
flowchart TD
  START["Candidate function EPB rear clamp hold"] --> G1{"G1 ASIL D and fail safe actuator"}
  G1 -->|"YES"| SAFE["Bind ASIL D safety partition"]
  G1 -->|"NO"| G2{"G2 regional rear I O"}
  G2 -->|"YES"| ZCU["Host in ZCU RL"]
  G2 -->|"NO"| EDGE["Retain dedicated edge ECU"]
  SAFE --> G2
  ZCU --> G4{"G4 MPU isolation and independent hold rail"}
  EDGE --> G4
  G4 -->|"YES"| PART["ZCU RL hardware isolated ASIL D partition plus CRIT 2"]
  G4 -->|"NO"| REP["Reparent to safety island or add MPU evidence"]
  PART --> G5{"G5 integrated brake packaging"}
  REP --> G5
  G5 -->|"YES"| MERGE["Merge into brake controller keeping EPB IDs"]
  G5 -->|"NO"| KEEP["Keep ECU CH EPB ZCU RL partition"]
```

```mermaid
flowchart LR
  subgraph INP["Demand and sensing"]
    SW["Driver park switch and auto hold"]
    VDC["ECU CH VDC hold authority"]
    BBW["ECU CH BBW service brake status"]
    SRS["ECU CH SRS crash and post crash flag"]
    WSS["Wheel speed and standstill"]
    TEMP["Caliper temperature and supply voltage"]
  end
  subgraph ECU["ECU CH EPB ASIL D ZCU RL partition"]
    CTRL["SWC CH EPB CTRL"]
    CLAMP["SWC CH EPB CLAMP"]
    SAFETY["SWC CH EPB SAFETY"]
    DIA["SWC CH EPB DIA"]
    RTE["AUTOSAR CP RTE MPU and E2E Transformer"]
  end
  subgraph ACT["Dual rear caliper actuators"]
    HBL["Left rear H bridge and motor"]
    HBR["Right rear H bridge and motor"]
    CURL["Left current and position feedback"]
    CURR["Right current and position feedback"]
  end
  SW -->|"LIN or CAN FD E2E P05"| DIA
  VDC -->|"Hold authority E2E P04"| DIA
  BBW -->|"Service status E2E P05"| DIA
  SRS -->|"Crash flag E2E P04 and SecOC"| DIA
  WSS --> DIA
  TEMP --> CLAMP
  DIA --> RTE
  RTE --> CTRL
  RTE --> SAFETY
  CTRL -->|"Apply release target clamp"| CLAMP
  SAFETY -->|"Dual inverted drive enable"| HBL
  SAFETY -->|"Dual inverted drive enable"| HBR
  CLAMP -->|"Left and right duty"| HBL
  CLAMP -->|"Left and right duty"| HBR
  CURL --> CLAMP
  CURR --> CLAMP
  CURL --> SAFETY
  CURR --> SAFETY
  SAFETY -->|"Hold state and warning"| DIA
```

---
