# ECU-CH-ESC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-esc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-esc.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-ESC` is the ASIL-D safety-island controller that closes the four-wheel slip and yaw-stability loops on a hydraulic modulator. It acquires four independent wheel-speed pulses, a direct yaw-rate/lateral-acceleration/longitudinal-acceleration IMU signal, steering-wheel angle and dual brake-pedal demand channels; computes reference yaw rate and side-slip derivative; and drives 4 inlet plus 4 outlet solenoid valves, a return pump motor and isolation/traction-control valves to apply individual four-wheel braking torque. Regulatory identity is fixed by UN R13-H §2.25 (direct yaw rate, estimated side-slip, driver steering monitoring, individual left/right wheel torque, propulsion-torque modification) and Annex 9 Part A (four-wheel individual braking torque, operation over full speed range except speed < 20 km/h, reverse, driver disable and <= 2 min start-up plausibility, activation concurrent with ABS/TCS) ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), accessed 2026-12-26). ABS behavior follows UN R13-H Annex 6: "full cycling" is repeated modulation, adhesion utilisation epsilon >= 0.75, driver warning on any electrical failure affecting ABS function, >= 80 % Type-0 performance (5.15 m/s²) under a single electrical failure, and sensor anomaly detection by 10 km/h (15 km/h when wheel non-rotation delays verification) ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26).

**Working concept in one sentence:** sense -> plausibilise -> estimate slip and desired yaw -> arbitrate ABS/TCS/ESC/HSA authority -> command hydraulic valve/pump phases -> monitor actuator and sensor response inside the FTTI -> degrade or fail-silent to conventional hydraulic service braking with a yellow warning.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-ESC` — Electronic Stability Control ECU / ABS hydraulic modulator ECU | Master catalogue §3 `USER-12` |
| Host | `SAFETY-ISLAND` — dedicated physically separate ECU mounted near the hydraulic modulator in the engine bay / underbody splash-protected zone | Master catalogue §3; D2 G1 |
| SoC class | AURIX TC4x-class 32-bit multicore safety MCU with lockstep core pair, hardware safety monitor, HSM and eFuse/ADC/timestringed PWM peripherals *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR Classic Platform (CP) R24-11/R23-11: OSEK/AUTOSAR OS, COM/CAN FD, E2E Profile 5 (wheel/pedal/status) and Profile 4 (yaw/IMU high-integrity PDUs), Dem/Dcm, FiM, NvM, WdgM, Csm/SecOC, HSM secure boot | Protocol §2; [AUTOSAR E2E Protocol Specification R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D Safety Goal `SG-CH-01` (prevent unintended loss of service braking) and `SG-CH-02` (prevent unintended yaw torque / loss of directional stability) *(OEM HARA pending)*; PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % for ASIL-D hardware targets | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) and [ISO 26262-5:2018 preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf), accessed 2026-12-26; domain `REQ-CH-SAF-001`, `REQ-CH-PERF-005` |
| FTTI / cycle | Safety FTTI 10–20 ms *(illustrative)*; 2–5 ms ESC/ABS control task, <= 10 ms pedal and slip estimation task *(illustrative)*; UN R13-H worst-axle brake response <= 0.6 s (sourced) | `REQ-CH-PERF-001`, `REQ-CH-PERF-003`; [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 |
| Power envelope | 12 V nominal LV supply; 9–16 V full-performance window *(assumption)*; cold-crank dip to 6 V *(illustrative)*; load-dump survival per ISO 16750-2 / LV 124 *(qualification target)*; pump motor peak 20–30 A for <= 3 s *(illustrative)*; quiescent < 2 mA after sleep *(illustrative)*; independent critical-rail feed separate from comfort shedding | `REQ-CH-ENV-002`, `REQ-CH-ENV-003`, `REQ-CH-ENV-005`; protocol §2 |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; -40 to +85 C operating ambient with thermal derating of pump duty above 105 C board temperature *(illustrative)*; thermal shutdown of pump driver never disables direct pedal-to-hydraulic fallback path | `REQ-CH-ENV-004`, `REQ-CH-ENV-005` |
| Compute / memory budget | ~25–35 % CPU load at 5 ms control task, 2–4 MB Flash, 256–512 KB RAM, 64 KB NvM calibration + DTC freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): regen-to-friction blend via `ECU-PT-VCU`, `ECU-CH-PED` dual demand and `ECU-CH-BBW` primary/redundant coordination. `VAR-PSUV-001` (premium SDV/ADS): direct ASIL-D ADAS stability channel and SOTIF gate. `VAR-CVAN-001` (commercial van): UN R13 Annex 13 ABS categories 1/2/3 and Annex 21 directional/roll-over stability; `ABS`+`ESC`+`TCS`+`HSA` packaging merge into `ECU-CH-EBCM` while keeping functional IDs and `Implements` traces | `REQ-CH-VAR-001..004`; D2 §6 consolidation note |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-ESC` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-safe actuator loop | **PASS — binding** | Retain `SAFETY-ISLAND` / `EDGE-LOCAL`; no Ethernet or ZCU in the closed loop |
| `G2` | Regional I/O, high channel count, local power switching | Not primary (hydraulic modulator I/O is local to the ECU, not zonal) | Local solenoid/pump drivers remain on the ESC board |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Delegated | Yaw prediction / MRM on `ECU-CH-CA`; final pressure-authority gate stays in D2 |
| `G4` | Safety redundancy / variant portability | Conditional | Independent supply/clock/bus for `ECU-CH-BBW-RED` and SecOC direct ADAS channel |
| `G5` | Certified legacy ABS/ESC algorithm reuse | Conditional | In `VAR-CEV-001` / `VAR-CVAN-001`, merge into `ECU-CH-EBCM` with signed variant coding; never drop ASIL-D DTC ownership |

```mermaid
flowchart TD
  START["Candidate function ESC ABS TCS"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH ESC"]
  G1 -->|"NO"| G2{"G2 regional high count I/O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS planning only"]
  ISLAND --> G4{"G4 redundancy or variant portability"}
  G4 -->|"YES"| IND["Add independent rail clock and CAN FD"]
  G4 -->|"NO"| DED["Dedicated single island ECU"]
  IND --> G5{"G5 certified legacy algorithm reuse"}
  DED --> G5
  G5 -->|"YES VAR CEV or CVAN"| EBCM["Package merge into ECU CH EBCM keeping ASIL D traces"]
  G5 -->|"NO"| KEEP["Keep ECU CH ESC functional ID"]
```

```mermaid
flowchart LR
  subgraph SENS["Sensors and inputs"]
    WSS["4 wheel speed inductive or Hall sensors"]
    IMU["Yaw rate and lateral or longitudinal accel IMU"]
    SAS["Steering wheel angle sensor"]
    PED["ECU CH PED dual pedal channels"]
    VDC["ECU CH VDC stability coordinator"]
    CA["ECU CH CA AEB and MRM requests"]
  end
  subgraph ECU["ECU CH ESC SAFETY ISLAND"]
    WSSSWC["SWC CH ESC WSS"]
    MODSWC["SWC CH ESC MOD"]
    MONSWC["SWC CH ESC MON"]
    DIASWC["SWC CH ESC DIA"]
    RTE["AUTOSAR CP RTE and E2E Transformer"]
  end
  subgraph ACT["Hydraulic modulator"]
    INV["4 inlet solenoid valves"]
    OUTV["4 outlet solenoid valves"]
    PUMP["Return pump and isolation valves"]
    PRS["Master and wheel circuit pressure sensors"]
  end
  WSS -->|"2 ms pulse integration"| WSSSWC
  IMU -->|"SPI E2E P04"| DIASWC
  SAS -->|"CAN FD E2E P05"| DIASWC
  PED -->|"Dual demand E2E P05"| DIASWC
  CA -->|"CAN FD E2E P04 and SecOC"| DIASWC
  VDC <-->|"Authority arbitration E2E P04"| DIASWC
  DIASWC --> RTE
  RTE --> WSSSWC
  RTE --> MODSWC
  WSSSWC -->|"Wheel omega and slip"| MODSWC
  MODSWC -->|"Valve duty and pump enable"| MONSWC
  MONSWC -->|"Guarded drive enable"| INV
  MONSWC -->|"Guarded drive enable"| OUTV
  MONSWC -->|"Guarded drive enable"| PUMP
  PRS -->|"Pressure feedback"| WSSSWC
  PRS -->|"Pressure feedback"| MODSWC
  MONSWC -->|"Fail silent and warning"| DIASWC
```

---
