# ECU-CH-ABS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-abs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-abs.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-ABS` is the ASIL-D safety-island controller that performs anti-lock wheel-slip regulation on four independently sensed wheels. It acquires wheel-speed pulse trains from inductive or Hall sensors, plausibilises them against vehicle acceleration and pedal demand, estimates slip ratio and wheel angular acceleration, and commands inlet hold, outlet dump and inlet build phases on the hydraulic modulator solenoids plus the return pump. Its regulatory identity is fixed by **UN R13-H 02 series Annex 6** (consolidated as EU 2026/502, 02 series in force 12 June 2025): "full cycling" means repeated modulation preventing directly controlled wheels from locking, and a brake application with only one modulation does **not** qualify (Annex 6 §2.7); adhesion utilisation must satisfy **epsilon >= 0.75** on low-adhesion (~0.3) and high-adhesion (~0.8) surfaces (§5.2.1–5.2.5); any electrical failure or sensor anomaly affecting ABS must activate the **specific yellow optical warning** (§4.1); sensor anomalies undetectable statically must be detected by **10 km/h**, or **15 km/h** where non-rotation of a wheel delays verification (§4.1.1); a single electrical failure affecting only ABS must still deliver **>= 80 % of Type-0 performance**, i.e. mean fully developed deceleration **>= 5.15 m/s²** and stopping distance `0.1 v + 0.0075 v²` (§4.2); ABS operation must not be adversely affected by magnetic or electrical fields and must demonstrate **UN R10** compliance (§4.3); no manual device may disconnect or change the ABS control mode (§4.4); energy-consumption tests require sustained full cycling followed by four stationary full actuations with secondary braking still available on the fifth (§5.1). ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), [UNECE R013Hr4am6e](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf), accessed 2026-12-26).

**Working concept in one sentence:** acquire four wheel-speed channels -> plausibilise and detect sensor anomaly -> compute slip and wheel acceleration -> classify build/hold/dump phases under a priority arbiter -> gate every solenoid and pump drive through an independent safety monitor -> fail-silent to conventional hydraulic service braking with the regulated yellow warning inside the FTTI.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-ABS` — ABS Control Module | Master catalogue §3 `USER-11` |
| Host | `SAFETY-ISLAND` — physically separate ASIL-D ECU mounted adjacent to the hydraulic modulator in the splash-protected engine-bay / underbody zone | Master catalogue §3; D2 `G1` |
| SoC class | AURIX TC3x-class 32-bit safety MCU with lockstep core pair, hardware safety monitor, HSM, current-mode wheel-speed input cells and timestringed PWM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS, COM/CAN FD, E2E Profile 5 (wheel-speed and pedal PDUs), Dem/Dcm/FiM/NvM/WdgM/Csm/SecOC, HSM secure boot | Protocol §2; [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | `SG-CH-01`: prevent unintended loss of service braking; `SG-CH-02`: prevent unintended yaw torque *(OEM HARA pending)*. ASIL-D hardware reference targets PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; `REQ-CH-SAF-001` |
| FTTI / cycle | Per-safety-goal FTTI 10–20 ms *(illustrative, not HARA-derived)*; 1 ms wheel-speed pulse ISR and 2–5 ms ABS modulation task *(illustrative)*; UN R13-H worst-axle brake response <= 0.6 s (sourced) | `REQ-CH-PERF-001`, `REQ-CH-PERF-003`; [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 |
| Power envelope | 12 V nominal LV supply, 9–16 V full performance *(assumption)*, cold-crank dip to 6 V *(illustrative)*, ISO 16750 / LV 124 load dump *(qualification target)*; pump peak 20–30 A for <= 3 s *(illustrative)*; critical rail independent of comfort shedding | `REQ-CH-ENV-002`, `REQ-CH-ENV-003` |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; -40 to +85 C ambient with pump duty derate above 105 C board temperature *(illustrative)*; thermal shutdown never disables passive hydraulic service braking | `REQ-CH-ENV-004` |
| Compute / memory budget | 20–30 % CPU load at 5 ms modulation task, 1–2 MB Flash, 128–256 KB RAM, 32 KB NvM calibration and DTC freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): regen cut-out on ABS intervention via `ECU-PT-VCU` while hydraulic fallback stays available. `VAR-PSUV-001` (premium SDV/ADS): ADS brake request is accepted only through `ECU-CH-VDC` authority gate with E2E + SecOC. `VAR-CVAN-001` (commercial van): UN R13 Annex 13 ABS categories 1/2/3. `ABS`+`ESC`+`TCS`+`HSA` packaging merges into `ECU-CH-EBCM` while `ECU-CH-ABS` functional ID, DTC ownership and `Implements` traces remain intact | `REQ-CH-VAR-001..004`; D2 §6 consolidation note |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-ABS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-silent actuator loop | **PASS — binding** | Retain `SAFETY-ISLAND` / `EDGE`; no Ethernet or ZCU in the closed ABS loop |
| `G2` | Regional I/O, high channel count, local power switching | Not primary (four wheel-speed inputs and modulator drivers are local to the brake ECU) | Wheel-speed and solenoid drivers remain on the ABS / EBCM board |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Delegated | Prediction and MRM planning on `ECU-CH-CA` / `HPC-ADAS`; pressure authority gate stays in D2 |
| `G4` | Safety redundancy / variant portability | Conditional | Independent rail, clock and CAN FD channel for ADS safety traffic; E2E P05 for wheel-speed PDUs |
| `G5` | Certified legacy ABS algorithm reuse | Conditional | In `VAR-CEV-001` / `VAR-CVAN-001`, merge into `ECU-CH-EBCM` with signed variant coding; never drop ASIL-D DTC ownership |

```mermaid
flowchart TD
  START["Candidate function ABS wheel slip regulation"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH ABS"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS planning only"]
  ISLAND --> G4{"G4 redundancy or variant portability"}
  G4 -->|"YES"| IND["Add independent rail clock and CAN FD"]
  G4 -->|"NO"| DED["Dedicated single island ECU"]
  IND --> G5{"G5 certified legacy algorithm reuse"}
  DED --> G5
  G5 -->|"YES VAR CEV or CVAN"| EBCM["Package merge into ECU CH EBCM keeping ASIL D traces"]
  G5 -->|"NO"| KEEP["Keep ECU CH ABS functional ID"]
```

```mermaid
flowchart LR
  subgraph SENS["Wheel sensing and demand"]
    WSS["4 inductive or Hall wheel speed sensors"]
    PED["ECU CH PED dual brake demand"]
    IMU["Longitudinal accel and yaw rate IMU"]
    VCU["ECU PT VCU regen status"]
    VDC["ECU CH VDC authority coordinator"]
  end
  subgraph ECU["ECU CH ABS SAFETY ISLAND"]
    WSSSWC["SWC CH ABS WSS"]
    SLIPSWC["SWC CH ABS SLIP"]
    MODSWC["SWC CH ABS MOD"]
    DIASWC["SWC CH ABS DIA"]
    RTE["AUTOSAR CP RTE E2E Transformer"]
  end
  subgraph ACT["Hydraulic modulator"]
    INV["4 inlet solenoid valves"]
    OUTV["4 outlet solenoid valves"]
    PUMP["Return pump motor"]
    PRS["Master and wheel circuit pressure sensors"]
  end
  WSS -->|"1 ms pulse integration"| WSSSWC
  PED -->|"Dual demand E2E P05"| DIASWC
  IMU -->|"E2E P04"| DIASWC
  VCU -->|"Regen availability"| DIASWC
  VDC -->|"Authority arbitration"| DIASWC
  DIASWC <--> RTE
  RTE <--> WSSSWC
  RTE <--> SLIPSWC
  RTE <--> MODSWC
  WSSSWC -->|"omega and wheel accel"| SLIPSWC
  SLIPSWC -->|"slip lambda and reference speed"| MODSWC
  MODSWC -->|"raw valve and pump request"| DIASWC
  DIASWC -->|"guarded drive enable"| INV
  DIASWC -->|"guarded drive enable"| OUTV
  DIASWC -->|"guarded drive enable"| PUMP
  PRS -->|"Pressure feedback"| WSSSWC
  PRS -->|"Pressure feedback"| MODSWC
```

```mermaid
flowchart LR
  subgraph PWR["Critical and comfort power domains"]
    BAT["12 V battery and alternator"]
    EF1["Critical eFuse PWR LV CRITICAL"]
    EF2["Comfort eFuse shedding domain"]
    CAP["Pump local bulk capacitance"]
  end
  subgraph SUP["ABS supply supervision"]
    MON["Supply and lockstep monitor"]
    ISO["Galvanically isolated wheel speed inputs"]
    DRV["Solenoid and pump driver ASIC"]
  end
  BAT --> EF1
  BAT --> EF2
  EF1 --> MON
  EF1 --> ISO
  EF1 --> DRV
  EF2 -->|"Sheddable non safety loads"| CAP
  MON -->|"Guarded enable and dual inverted word"| DRV
  ISO -->|"Current mode open short detection"| MON
  DRV -->|"Current feedback"| MON
```

---
