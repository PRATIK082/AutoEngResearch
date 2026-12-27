# ECU-CH-EBCM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ebcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ebcm.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-CH-EBCM` is the production-packaged ASIL-D electronic brake control module that merges `ECU-CH-ABS` (anti-lock slip regulation), `ECU-CH-ESC` (yaw/lateral stability), `ECU-CH-TCS` (drive-wheel traction control) and `ECU-CH-HSA` (hill start assist) onto one hydraulic modulator ECU. It acquires four wheel-speed pulses, direct yaw-rate/lateral/longitudinal acceleration, steering angle and dual `ECU-CH-PED` brake-demand channels; drives 4 inlet plus 4 outlet solenoid valves, a return pump and isolation/traction valves; and coordinates regen-to-friction blending, ADAS AEB/MRM requests and ETBS energy management. UN R13-H 02 series (EU 2026/502) adds a dedicated Electrical Transmission Braking System chapter for systems whose service braking relies exclusively on electrical energy storage: eight full brake pedal applications followed by secondary braking on the ninth, an Energy Management System, red warning when two independent circuits no longer ensure secondary performance, acoustic signal no later than 60 s after red warning, and a Low Energy Emergency Function reducing speed to at most 20 km/h within 60 s after the acoustic signal, with Annex 8 requiring FMEA/FTA, safety strategy, fallback description and verification plans ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26). ESC behaviour follows UN R13-H §2.25 and Annex 9 Part A ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), accessed 2026-12-26) and FMVSS 126 S5.1.1–S5.1.3 ([eCFR 49 CFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26); ABS follows UN R13-H Annex 6 (full cycling, adhesion utilisation epsilon >= 0.75, >= 80 percent Type-0 performance 5.15 m/s² under single electrical failure, sensor anomaly detection by 10 km/h or 15 km/h when wheel non-rotation delays verification).

**Working concept in one paragraph.** After HSM secure boot and signed variant binding, `SWC-CH-EBCM-SAFETY` confirms dual-rail supply, valve current feedback and brake energy reserve. `SWC-CH-EBCM-ABS` computes wheel slip, reference speed and ABS phase modulation with ABS wheel-slip ceiling priority; `SWC-CH-EBCM-ESC` computes desired yaw, side-slip derivative, TCS/HSA interventions and ADAS AEB/MRM pressure gating; `SWC-CH-EBCM-HYD` allocates valve/pump phases, regen-to-friction blend and ETBS energy management. Every command passes an independent dual-inverted safety gate in `SAFETY` before PWM drive. On fault the module degrades modulation, drives the yellow ABS/ESC tell-tale and preserves conventional hydraulic or independent backup braking; on ETBS reserve exhaustion it escalates through the red/acoustic warning and low-energy emergency deceleration ladder.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([D2 domain §1.2](../domains/02-chassis-braking-dynamics.md)) | Assessment for `ECU-CH-EBCM` | Placement consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI under 20 ms *(illustrative)*, fail-safe actuator loop | **PASS — binding.** ABS/ESC modulation and ETBS emergency function must not depend on ZCU scheduling | Retain dedicated `SAFETY-ISLAND` with lockstep core pair, critical rail and local solenoid/pump drivers |
| `G2` | Regional high-count I/O, local power switching | Local to modulator board, not zonal | Valve/pump power stages stay on EBCM PCB; no ZCU in the modulation loop |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Delegated | `ECU-CH-VDC` / `ECU-CH-CA` advise; EBCM retains final pressure-authority gate |
| `G4` | Safety redundancy / variant portability | **PASS — conditional on real channel independence (G2).** Independent booster, ESC, redundant brake unit or hydraulic fallback must be physically evidenced | Verify independent supply, clock, bus and actuator path plus ISO 26262-9 Clause 7 DFA before any `B(D)+B(D)` claim |
| `G5` | Certified legacy ABS/ESC algorithm reuse | **PASS — primary rationale.** Production consolidates certified ABS/TCS/ESC/HSA algorithms into one EBCM | Functional IDs `ABS`, `ESC`, `TCS`, `HSA`, `VDC` keep their safety goals, DTC ownership and `Implements` traces |

```mermaid
flowchart TD
  START["Candidate function EBCM merge"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH EBCM"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS advisory only"]
  ISLAND --> G4{"G4 real independent backup channel"}
  G4 -->|"YES"| IND["Bind independent supply clock bus and actuator path"]
  G4 -->|"NO"| NODEC["No decomposition credit one channel only"]
  IND --> G5{"G5 certified ABS ESC TCS HSA reuse"}
  NODEC --> G5
  G5 -->|"YES"| MERGE["Merge functional IDs keeping safety and DTC ownership"]
  G5 -->|"NO"| KEEP["Keep discrete functional allocation"]
```

### 1.2 Host, SoC class, stack, envelopes and variants

| Attribute | Value | Basis |
|---|---|---|
| Host | `SAFETY-ISLAND` — dedicated hydraulic modulator-mounted ECU in engine bay / underbody splash-protected zone | Master catalogue §3 `WEB-A4`; D2 `G1`, `G5` |
| SoC class | `AURIX TC4x`-class 32-bit multicore lockstep safety MCU with HSM, hardware safety monitor, eFuse/ADC/time-triggered PWM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R26-11/R24-11: OSEK/AUTOSAR OS, CAN FD COM, E2E Profile 5 (wheel-speed/pedal/status) and Profile 4 (IMU/ADAS high-integrity PDUs), SecOC, Dem/Dcm/FiM/NvM/WdgM, Csm/HSM secure boot, UDS/DoIP diagnostics | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D Safety Goals `SG-CH-EBCM-001` (prevent loss of service braking including ETBS reserve exhaustion) and `SG-CH-EBCM-002` (prevent unintended yaw torque), plus inherited `SG-CH-01/02` from `ECU-CH-ESC` *(OEM HARA pending)*; ASIL-D reference PMHF under 10 FIT (10^-8/h), SPFM >= 99 percent, LFM >= 90 percent; public braking-loss analysis target 10 FIT | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [TI FIT/FMEDA summary](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), [GM braking-loss analysis report](https://thebrakereport.com/gm-engineers-develop-analysis-tool-for-brake-by-wire-systems), accessed 2026-12-26 |
| FTTI / cycle | Safety FTTI 10–20 ms *(illustrative)*; 2–5 ms pressure modulation, <= 10 ms slip/yaw estimation, 20 ms ETBS energy-management task *(illustrative)*; ISO 26262-4 6.4.2 NOTE 3 explicitly uses a brake-by-wire power-supply safety mechanism for specifying emergency operation tolerance time interval when safe state is unreachable within FTTI | `REQ-CH-PERF-003`; [ISO 26262-4:2018](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26; D2 G11 |
| Power / ETBS reserve | 12 V nominal LV, 9–16 V full performance *(assumption)*, 6 V cold-crank dip *(illustrative)*; ETBS electrical storage sized for **8 full brake pedal applications** and secondary braking on the **9th** (sourced UN R13-H 02 series), monitored by EMS; `PWR-LV-CRITICAL` independent feed; pump motor peak 20–30 A for <= 3 s *(illustrative)* | [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26; `REQ-CH-ENV-002/003` |
| Thermal / EMC | -40 to +125 C junction grade *(assumption)*; -40 to +85 C ambient with pump duty derate above 105 C board temperature *(illustrative)*; UN R10 EMC compliance required by UN R13-H Annex 6 §4.3; thermal shutdown never disables passive hydraulic fallback | `REQ-CH-ENV-001`, `REQ-CH-ENV-004` |
| Compute / memory | 25–35 percent CPU at 5 ms *(illustrative)*; 2–4 MB Flash, 256–512 KB RAM, 64 KB NvM calibration + DTC freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001`: regen-to-friction blend 0.2–0.3 g with `ECU-PT-BMS`/`VCU`/`MCU`, dual `ECU-CH-PED` demand, BBW primary/redundant coordination; `VAR-PSUV-001`: direct ASIL-D ADAS AEB/MRM stability gate and SOTIF cancellation; `VAR-CVAN-001`: UN R13 Annex 13 ABS categories and Annex 21 directional/roll-over stability, two independent circuits each acting on at least two wheels | D2 §6 note; [Bosch ESP hev module](https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module), [GRVA-16-07e](https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf), accessed 2026-12-26 |

```mermaid
flowchart LR
  subgraph SENS["Sensors and demand"]
    WSS["4 wheel speed sensors"]
    IMU["Yaw rate and accel IMU"]
    SAS["Steering wheel angle"]
    PED["ECU CH PED dual demand"]
    CA["ECU CH CA AEB and MRM"]
    VCU["ECU PT VCU regen blend"]
  end
  subgraph EBCM["ECU CH EBCM SAFETY ISLAND"]
    SAF["SWC CH EBCM SAFETY"]
    ABS["SWC CH EBCM ABS"]
    ESC["SWC CH EBCM ESC"]
    HYD["SWC CH EBCM HYD"]
  end
  subgraph MOD["Hydraulic modulator and ETBS"]
    VALVES["4 inlet and 4 outlet solenoids"]
    PUMP["Return pump and isolation valves"]
    PRS["Master and wheel circuit pressure sensors"]
    STOR["ETBS electrical energy reserve"]
  end
  WSS -->|"1 ms pulse integration"| ABS
  IMU -->|"CAN FD E2E P04"| ESC
  SAS -->|"CAN FD E2E P05"| ESC
  PED -->|"Dual demand E2E P05"| ABS
  CA -->|"SecOC P04 periodic"| ESC
  VCU -->|"Regen availability E2E P05"| HYD
  ABS -->|"Slip and ABS ceiling"| HYD
  ESC -->|"Yaw TCS HSA requests"| HYD
  HYD -->|"Raw valve and pump request"| SAF
  SAF -->|"Dual inverted guarded enable"| VALVES
  SAF -->|"Dual inverted guarded enable"| PUMP
  PRS -->|"Pressure feedback"| ABS
  PRS -->|"Pressure feedback"| HYD
  STOR -->|"EMS reserve state"| HYD
  SAF -->|"Warning lamp and DTC"| SENS
```

---
