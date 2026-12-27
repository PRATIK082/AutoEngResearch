# ECU-CH-TCS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tcs.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-TCS` is the ASIL-D safety-island controller that prevents excessive driven-wheel slip during acceleration by combining **propulsion-torque truncation** with **individual differential braking**. It consumes four wheel-speed channels, longitudinal and lateral acceleration, steering angle, driver accelerator demand and powertrain torque/regen availability; computes per-wheel slip ratio and drive-wheel acceleration; and publishes a bounded `CH_TCS_TorqueCut` (Nm) request to `ECU-PT-VCU` / `ECU-PT-ECM` / `ECU-PT-MCU` / `ECU-PT-EAXLE` plus a `CH_TCS_BrakeDiff` (bar) request to `ECU-CH-ESC` / `ECU-CH-EBCM`. Its regulatory coupling is fixed by **UN R13-H §2.25.5** (ESC definition includes "modification of propulsion torque"), **Annex 9 Part A 2.3** (ESC remains activatable when ABS or TCS is active) and **FMVSS 126 S5.1.3** (ESC activatable even when TCS is active) ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), [eCFR 49 CFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26). ABS / ESC stability authority always overrides TCS requests so traction intervention cannot violate the ABS slip ceiling or provoke yaw instability on split-mu.

**Working concept in one sentence:** sense wheel speeds and driver propulsion demand -> plausibilise drive-wheel slip -> arbitrate torque truncation before differential braking -> gate every powertrain and brake request through an independent safety monitor with E2E/SecOC -> fail silent by zeroing the torque-cut request and releasing differential braking so driver propulsion and service braking return.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-TCS` — Traction Control ECU | Master catalogue §3 `USER-13` |
| Host | `SAFETY-ISLAND` — dedicated ASIL-D controller co-located with the hydraulic modulator / brake control electronics, functionally separate from powertrain torque control | Master catalogue §3; D2 `G1` |
| SoC class | AURIX TC3x-class 32-bit safety MCU with lockstep pair, hardware safety monitor, HSM and CAN FD peripherals *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS, COM/CAN FD, E2E Profile 5 (wheel-speed and torque PDUs), Dem/Dcm/FiM/NvM/WdgM/Csm/SecOC, HSM secure boot | Protocol §2; [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | `SG-CH-01` prevent unintended loss of service braking and `SG-CH-02` prevent unintended yaw torque / unintended deceleration *(OEM HARA pending)*; ASIL-D hardware reference targets PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; `REQ-CH-SAF-001` |
| FTTI / cycle | 20 ms *(illustrative — domain baseline, not HARA-derived)* for torque-cut supervision; 5–10 ms slip and arbitration task *(illustrative)*; 2–5 ms brake-modulator interface for differential braking *(illustrative)* | `REQ-CH-PERF-003`, D2 §6 `ECU-CH-TCS` |
| Power envelope | 12 V nominal LV supply, 9–16 V full performance *(assumption)*, cold-crank dip to 6 V *(illustrative)*, ISO 16750 / LV 124 transient survival *(qualification target)*; supply from `PWR-LV-CRITICAL` | `REQ-CH-ENV-002`, `REQ-CH-ENV-003` |
| Thermal envelope | -40 to +125 C junction-grade *(assumption)*; -40 to +85 C ambient *(assumption)*; thermal derate of differential-brake duty above 105 C board temperature *(illustrative)* | `REQ-CH-ENV-004` |
| Compute / memory budget | 15–25 % CPU load at 10 ms task, 1–2 MB Flash, 128–256 KB RAM, 32 KB NvM calibration and freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): regen-torque truncation coordinated with `ECU-PT-VCU`/`ECU-PT-EAXLE` and friction-blend limits; `VAR-PSUV-001` (premium SDV/ADS): ADS torque request accepted only via `ECU-CH-VDC` with E2E + SecOC and SOTIF cancellation; `VAR-CVAN-001` (commercial van): UN R13 Annex 13 ABS/ESC concurrent traction authority. `ABS`+`ESC`+`TCS`+`HSA` packaging merges into `ECU-CH-EBCM` while `ECU-CH-TCS` functional ID, DTC ownership and `Implements` traces remain intact | `REQ-CH-VAR-001..004`; D2 §6 consolidation note |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-TCS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-silent torque/brake authority loop | **PASS — binding** | Retain `SAFETY-ISLAND` / `EDGE`; torque-cut arbiter not hosted on zonal QM compute |
| `G2` | Regional I/O, high channel count, local power switching | Not primary (wheel-speed and brake modulator I/O are brake-local) | Differential brake commands are executed on the brake modulator |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Delegated | Driver intent and ADS torque planning on `HPC-ADAS`; final authority gate stays in D2 |
| `G4` | Safety redundancy / variant portability | Conditional | Independent rail, clock and E2E/SecOC channel for powertrain torque interface |
| `G5` | Certified legacy algorithm reuse | Conditional | In `VAR-CEV-001` / `VAR-CVAN-001`, merge into `ECU-CH-EBCM` with signed variant coding; retain ASIL-D DTC ownership |

```mermaid
flowchart TD
  START["Candidate function TCS drive wheel slip control"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH TCS"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS planning only"]
  ISLAND --> G4{"G4 redundancy or variant portability"}
  G4 -->|"YES"| IND["Add independent rail clock and protected CAN FD"]
  G4 -->|"NO"| DED["Dedicated single island ECU"]
  IND --> G5{"G5 certified legacy algorithm reuse"}
  DED --> G5
  G5 -->|"YES VAR CEV or CVAN"| EBCM["Merge into ECU CH EBCM keeping ASIL D traces"]
  G5 -->|"NO"| KEEP["Keep ECU CH TCS functional ID"]
```

```mermaid
flowchart LR
  subgraph SENS["Vehicle and powertrain inputs"]
    WSS["4 wheel speed sensors"]
    IMU["Longitudinal and lateral accel IMU"]
    SAS["Steering wheel angle sensor"]
    ACC["Driver accelerator demand"]
    PT["ECU PT VCU ECM MCU EAXLE torque and regen status"]
    VDC["ECU CH VDC stability coordinator"]
  end
  subgraph ECU["ECU CH TCS SAFETY ISLAND"]
    SLIP["SWC CH TCS SLIP"]
    TRQ["SWC CH TCS TRQ"]
    BRD["SWC CH TCS BRD"]
    DIA["SWC CH TCS DIA"]
    RTE["AUTOSAR CP RTE and E2E Transformer"]
  end
  subgraph ACT["Protected actuators"]
    TORQUE["Powertrain torque truncation interface"]
    DIFF["ESC EBCM differential brake interface"]
    WARN["TCS and ESC telltale and Dem"]
  end
  WSS -->|"1 ms pulse integration"| SLIP
  IMU -->|"E2E P04"| DIA
  SAS -->|"E2E P05"| DIA
  ACC -->|"E2E P05"| DIA
  PT -->|"Torque and regen availability E2E P05"| DIA
  VDC <-->|"Yaw and ABS ceiling arbitration"| DIA
  DIA <--> RTE
  RTE <--> SLIP
  RTE <--> TRQ
  RTE <--> BRD
  SLIP -->|"Drive wheel slip and accel"| TRQ
  TRQ -->|"Raw torque cut request"| DIA
  BRD -->|"Raw differential brake request"| DIA
  DIA -->|"Guarded E2E protected request"| TORQUE
  DIA -->|"Guarded E2E protected request"| DIFF
  DIA --> WARN
```

```mermaid
flowchart LR
  subgraph PATHS["Authority and fallback topology"]
    DRV["Driver accelerator and brake pedals"]
    TCS["ECU CH TCS torque arbiter"]
    VCU["ECU PT VCU and drive inverters"]
    ESC["ECU CH ESC or EBCM modulator"]
    VDC["ECU CH VDC stability gate"]
  end
  DRV -->|"Demand baseline"| VCU
  DRV -->|"Service brake demand"| ESC
  TCS -->|"Bounded negative torque offset only"| VCU
  TCS -->|"Differential pressure within ABS ceiling"| ESC
  VDC <-->|"Yaw override higher priority"| TCS
  VDC <-->|"Torque limit and stability override"| VCU
  TCS -->|"Fail silent zero torque cut and no diff brake"| DRV
```

---
