# ECU-CH-ESC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-esc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-esc.md).

# ECU-CH-ESC — Electronic Stability Control / ABS Hydraulic Modulator ECU: Deep Per-ECU V-Model Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D2 Chassis, Braking & Dynamics  
**Canonical ID:** `ECU-CH-ESC` (input `USER-12`) · **Domain SWC ancestors:** `SWC-CH-ESC-YAW`, `SWC-CH-ESC-STAB`, `SWC-CH-ESC-PRES`, `SWC-CH-ESC-E2E`  
**Status:** Active derivation on `research/domain-ecu-vmodel-deep-research`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, bench and HIL sign-off *(assumption)*.  
**Baselines:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md) · [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [D2 architecture engineering detail](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md) · [Diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md). Local-only tooling is referenced as plain-code `spec-kit` and `spec-kit-v-model` (no links).  
**Sourcing rule:** All numeric values not quoted from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*. Diagram labels are quoted ASCII with no HTML line-break tags; only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` are used.

---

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

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-ESC-001` | Service braking with ABS full cycling | Driver | IG_ON, `ARMED`, brake demand > 0, wheel slip above threshold | Dual pedal demand -> slip control -> inlet hold / outlet dump / inlet build repeated modulation -> epsilon >= 0.75 | ASIL-D | `UC-CH-001`, `REQ-CH-FUN-001`, `ECU-CH-ESC` |
| `UC-ESC-002` | Oversteer yaw stabilisation on split-mu | Driver + road | Yaw-rate residual vs desired-yaw model exceeds threshold, speed >= 20 km/h | Direct yaw rate + side-slip derivative -> correcting yaw moment via outer front or inner rear wheel brake -> torque truncation request | ASIL-D | `UC-CH-002`, `REQ-CH-FUN-002`, `ECU-CH-ESC`, `ECU-CH-VDC` |
| `UC-ESC-003` | Understeer intervention and traction control | Driver + road | Desired yaw exceeds achieved yaw or drive-wheel slip above target | Individual inner-rear braking + `CH_VDC_TorqueLimit` to `ECU-PT-VCU` / `ECU-PT-EAXLE` | ASIL-D | `UC-CH-002`, `REQ-CH-IF-003`, `ECU-CH-ESC` |
| `UC-ESC-004` | Concurrent ABS + ESC + TCS activation | Driver | Low-mu braking during cornering | Authority arbiter preserves ABS wheel-slip ceiling while applying ESC differential pressure; ESC remains active when ABS/TCS active per UN R13-H Annex 9 Part A 2.3 | ASIL-D | `UC-CH-001`, `UC-CH-002`, `REQ-CH-FUN-002`, `ECU-CH-ESC` |
| `UC-ESC-005` | Hill start assist hold and release | Driver | Grade standstill, brake release to launch | Grade/standstill estimate holds hydraulic pressure until launch torque hysteresis satisfied *(illustrative)* | ASIL-D | `UC-CH-003`, `REQ-CH-FUN-003`, `ECU-CH-HSA`, `ECU-CH-ESC` |
| `UC-ESC-006` | ADAS AEB / MRM pressure request gating | `ECU-CH-CA` / ADS | ODD valid, AEB decel or MRM stability request | E2E + SecOC check -> `SWC-CH-ESC-MON` plausibility and authority gate -> pressure command; ODD/confidence loss cancels | ASIL-D + SOTIF | `UC-CH-005`, `REQ-CH-FUN-004`, `REQ-CH-SEC-002`, `ECU-CH-ESC` |
| `UC-ESC-007` | Fault degradation, yellow warning and workshop diagnostics | Driver / workshop | Wheel-speed sensor open, IMU fault, pump over-temperature, E2E loss or UDS actuator routine | Dem event + yellow ESC/ABS warning, degrade to non-ABS hydraulic service braking with >= 5.15 m/s² (single electrical ABS failure per UN R13-H Annex 6 4.2), freeze frame, `0x19` / `0x22` / `0x31` diagnostics | ASIL-D | `UC-CH-012`, `REQ-CH-DIA-001..003`, `ECU-CH-ESC` |

```mermaid
flowchart TD
  IN["Inputs plausibilised WSS IMU SAS PED"] --> DRV{"Brake demand above zero"}
  DRV -->|"NO"| ARM["ARMED monitor only"]
  DRV -->|"YES"| SLIP{"Peak wheel slip above ABS limit"}
  DRV -->|"YES"| YAW{"Yaw and side slip error above ESC limit"}
  SLIP -->|"YES"| ABS["ABS full cycling priority"]
  SLIP -->|"NO"| YAW
  YAW -->|"YES"| ESC["ESC individual wheel differential brake"]
  YAW -->|"NO"| NORM["Normal graduated service brake"]
  ABS --> ARB["Authority arbiter ABS ceiling plus ESC yaw moment"]
  ESC --> ARB
  ARB --> GATE{"MON safety gate pass"}
  GATE -->|"YES"| HYD["Hydraulic valve and pump modulation"]
  GATE -->|"NO"| SAFE["Fail silent to conventional hydraulic braking and yellow warning"]
  HYD --> FB["Pressure and wheel acceleration feedback"]
  FB --> IN
```

---

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-FUN-001` | SYS.1 / SWE.1 | Convert dual pedal demand into graduated service braking and execute repeated ABS full cycling on all four wheels | UN R13-H Annex 6 definition of full cycling and Type-0 performance | ASIL-D / P0 | `REQ-CH-FUN-001`, `UC-CH-001` | `ATP-ESC-001` track Type-0; `STP-ESC-001` HIL low-mu | `UC-ESC-001` |
| `REQ-ESC-FUN-002` | SYS.1 / SWE.1 | Compute reference yaw rate from steering angle and speed using a desired-yaw model, directly measure yaw rate and estimate side-slip derivative | UN R13-H §2.25.2–2.25.3 ESC definition | ASIL-D / P0 | `REQ-CH-FUN-002`, `UC-CH-002` | `ATP-ESC-002` Sine with Dwell; `UTP-ESC-WSS-002` | `UC-ESC-002` |
| `REQ-ESC-FUN-003` | SWE.1 / SWE.3 | Apply individual four-wheel pressure commands to generate a correcting yaw moment for oversteer and understeer, concurrent with ABS and TCS | UN R13-H Annex 9 Part A 2.1 and 2.3 | ASIL-D / P0 | `REQ-CH-FUN-002`, `UC-CH-002` | `ITP-ESC-MOD-001` valve bench; `ATP-ESC-002` | `UC-ESC-002`, `UC-ESC-004` |
| `REQ-ESC-FUN-004` | SWE.1 | Modify propulsion torque via `CH_VDC_TorqueLimit` to `ECU-PT-VCU` / `ECU-PT-EAXLE` when ESC torque assistance is required | UN R13-H §2.25.5 propulsion-torque modification | ASIL-D / P1 | `REQ-CH-IF-003`, `UC-CH-002` | `ITP-ESC-004` bus integration | `UC-ESC-003` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-PERF-001` | SYS.1 | Achieve Type-0 mean fully developed deceleration >= 6.43 m/s² (engine disconnected) and worst-axle brake force within <= 0.6 s | UN R13-H §2.1.1 and §3.1.1 sourced limits | ASIL-D / P0 | `REQ-CH-PERF-001`, `REQ-CH-FUN-001` | `ATP-ESC-001` vehicle track | `UC-ESC-001` |
| `REQ-ESC-PERF-002` | SYS.2 / SWE.2 | Run wheel-speed/slip task <= 10 ms and pressure-modulation task at 2–5 ms with bounded jitter and no task overrun *(illustrative)* | FTTI 10–20 ms *(illustrative)* allocation | ASIL-D / P0 | `REQ-CH-PERF-003` | `ITP-ESC-002` OS timing trace; `STP-ESC-002` CPU load injection | `UC-ESC-001`, `UC-ESC-002` |
| `REQ-ESC-PERF-003` | SYS.1 / SWE.3 | Detect and react to a safety-relevant sensor or actuator fault within 10–20 ms FTTI *(illustrative)* before unsafe pressure persists | `SG-CH-01` FTTI budget | ASIL-D / P0 | `REQ-CH-SAF-001` | `STP-ESC-003` fault injection at HIL | `UC-ESC-007` |
| `REQ-ESC-PERF-004` | SYS.2 | Retain >= 5.15 m/s² Type-0 capability (80 % of prescribed performance) under a single electrical failure affecting ABS only | UN R13-H Annex 6 §4.2 sourced limit | ASIL-D / P0 | `REQ-CH-SAF-001` | `ATP-ESC-003` single-failure braking run | `UC-ESC-007` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-SAF-001` | SYS.1 | `SG-CH-01`: prevent unintended loss of service braking; `SG-CH-02`: prevent unintended yaw torque; FTTI 10–20 ms *(illustrative)*; safe state = fail-silent primary modulation with conventional hydraulic braking and yellow warning | HARA of loss of braking / unintended destabilisation | ASIL-D / P0 | `REQ-CH-SAF-001`, `HAZ-CH-001` | `ATP-ESC-001`, `STP-ESC-003` | `UC-ESC-007` |
| `REQ-ESC-SAF-002` | SYS.2 / HWE | Achieve ASIL-D hardware targets PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % at item level through lockstep core, dual-rail supply, independent watchdog and valve current feedback | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; ASIL decomposition `B(D)+B(D)` only with proven independence | ASIL-D / P0 | `REQ-CH-SAF-002`, `REQ-CH-PERF-005` | `STP-ESC-004` FMEDA and fault injection | `UC-ESC-007` |
| `REQ-ESC-SAF-003` | SWE.1 / SWE.3 | Dual-inverted storage for valve/pump enable, independent monitor core check of pressure request vs pedal and yaw plausibility, and E2E CRC/counter check before any solenoid energisation | Freedom from interference and ASIL-D defensive pattern (Decomposition Standard §7) | ASIL-D / P0 | `REQ-CH-SAF-001`, `MOD-CH-001` | `UTP-ESC-MON-001`, `ITP-ESC-003` | `UC-ESC-006`, `UC-ESC-007` |
| `REQ-ESC-SAF-004` | SYS.2 | Prevent bus-off / flooding and zonal QM tasks from delaying ESC closed-loop tasks through hardware-isolated `SAFETY-ISLAND` scheduling and FFI budget | `G1` placement gate; [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-005`, `G1` | `STP-ESC-005` bus-load and interference test | `UC-ESC-007` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signature-verified A/B images and rollback protection before enabling hydraulic modulation | UN R155 / ISO/SAE 21434 against malicious calibration or firmware | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-ESC-006` signed/unsigned image test | `UC-ESC-007` |
| `REQ-ESC-SEC-002` | SYS.2 / SWE.2 | Protect `CA_AEB_DecelReq`, `CA_MRM_SteerReq` and ADAS stability PDUs with SecOC MAC + freshness value; protect chassis PDUs with AUTOSAR E2E P04/P05 | `REQ-CH-SEC-002`, spoofing / replay TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-ESC-005` replay and MAC mismatch | `UC-ESC-006` |
| `REQ-ESC-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` calibration writes and `0x31` actuator routines unless UDS `0x27`/`0x29` authentication passes and vehicle is at standstill with brake pedal released *(assumption)* | `REQ-CH-SEC-004`; workshop safing | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-ESC-006` negative-response test | `UC-ESC-007` |
| `REQ-ESC-SEC-004` | SYS.2 | Block OTA activation while `ABS_ACTIVE`, `ESC_ACTIVE` or `HSA_HOLD` is set; log security events to `ECU-SY-EDR` / IDS | `REQ-CH-SEC-003`; UN R156 safe-state update gate | ASIL-D / SEC-P1 | `REQ-CH-SEC-003` | `ATP-ESC-004` OTA inhibition test | `UC-ESC-007` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-ESC-006` UDS conformance | `UC-ESC-007` |
| `REQ-ESC-DIA-002` | SWE.1 | Store DTC plus freeze frame for wheel-speed plausibility, yaw/IMU implausibility, pressure sensor divergence, pump/valve electrical faults, E2E/SecOC loss and lost communication, and drive the yellow ABS/ESC warning lamp | UN R13-H Annex 6 §4.1 optical warning; `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-ESC-003` fault injection | `UC-ESC-007` |
| `REQ-ESC-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for inlet/outlet valve self-test, pump prime and pressure-sensor offset learn only under authenticated workshop safing conditions | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-ESC-007` routine test | `UC-ESC-007` |
| `REQ-ESC-DIA-004` | SYS.2 | Report RXSWIN, part-number and calibration-signature DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified brake software | `REQ-CH-DIA-005`, UN R156 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-ESC-004` RXSWIN check | `UC-ESC-007` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, enable regen-to-friction blend coordination with `ECU-PT-VCU` and dual `ECU-CH-PED` demand arbitration while retaining hydraulic ABS/ESC | `REQ-CH-VAR-001` | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-ESC-005` BEV blend validation | `UC-ESC-001`, `UC-ESC-003` |
| `REQ-ESC-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable direct ASIL-D ADAS stability channel and SOTIF-trigger cancellation of low-confidence requests | `REQ-CH-VAR-002`, ISO 21448:2022 | ASIL-D / P0 | `REQ-CH-VAR-002`, `REQ-CH-SAF-004` | `STP-ESC-007` SOTIF trigger injection | `UC-ESC-006` |
| `REQ-ESC-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure UN R13 Annex 13 ABS category and Annex 21 directional/roll-over stability parameters via signed variant coding | `REQ-CH-VAR-003` | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-ESC-006` heavy-vehicle test | `UC-ESC-002` |
| `REQ-ESC-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so a packaging merge into `ECU-CH-EBCM` never drops safety goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004` | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-ESC-008` variant-matrix audit | `UC-ESC-007` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-IF-001` | SYS.2 / SWE.2 | Protect wheel-speed, yaw/IMU and pedal PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID) or Profile 4 (CRC-32P4 poly 0x1F4ACFB13, 16-bit counter, 16-bit length, 32-bit explicit Data ID), little-endian byte order | [AUTOSAR E2E Protocol Specification R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-26; `REQ-CH-IF-001` | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-ESC-005` CRC/counter fault injection | `UC-ESC-001`, `UC-ESC-006` |
| `REQ-ESC-IF-002` | SWE.1 | Supervise dual pedal channels `CH_PED_Demand_a` (m/s²) and `CH_PED_Demand_b` (m/s²) with independent E2E Data IDs; divergence > 10 % for > 30 ms *(illustrative)* sets plausibility fault and degrades to safe hydraulic demand | `REQ-CH-IF-002` | ASIL-D / P0 | `REQ-CH-IF-002` | `UTP-ESC-WSS-004`, `STP-ESC-003` | `UC-ESC-001`, `UC-ESC-007` |
| `REQ-ESC-IF-003` | SWE.2 | Publish `CH_IMU_YawRate` (deg/s), `CH_ESC_YawErr` (deg/s), `CH_ESC_PressureCmd` (bar), `CH_VDC_TorqueLimit` (Nm) and `CH_WSS_1..4` (rad/s) with explicit units, integer scaling and timeout supervision | D2 §6 `ECU-CH-ESC` signal list | ASIL-D / P0 | `REQ-CH-IF-003`, D2 §6 | `ITP-ESC-002` signal matrix check | `UC-ESC-002`, `UC-ESC-003` |
| `REQ-ESC-IF-004` | SWE.1 | Accept `CA_AEB_DecelReq` (m/s²) and `CA_MRM_SteerReq` (deg) only with valid E2E + SecOC and heartbeat interval <= 100 ms *(illustrative)*; on timeout cancel ADAS stability request without cancelling driver braking | `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-ESC-007` heartbeat loss | `UC-ESC-006` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so radiated or conducted disturbance cannot cause unintended solenoid actuation or loss of wheel-speed sensing | UN R13-H Annex 6 §4.3 requires compliance with UN R10 | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-ESC-008` EMC chamber | `UC-ESC-007` |
| `REQ-ESC-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without losing non-volatile calibration or entering an unsafe valve state | `REQ-CH-ENV-002`, protocol §2 | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-ESC-009` supply transient bench | `UC-ESC-007` |
| `REQ-ESC-ENV-003` | SYS.2 / HWE | Feed ESC critical rail from `PWR-LV-CRITICAL` independent of comfort load shedding; one eFuse trip shall never remove both primary modulation and backup brake demand path | `REQ-CH-ENV-003` | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-ESC-004` power fault injection | `UC-ESC-007` |
| `REQ-ESC-ENV-004` | HWE / SWE.1 | Thermally derate pump duty above 105 C board temperature *(illustrative)* while prioritising driver service braking over comfort or ADAS stability functions; pump shutdown shall never disable passive hydraulic braking | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-ESC-007` thermal soak | `UC-ESC-001`, `UC-ESC-007` |

---

## 4. V-Model Chain with Paired ATP / STP / ITP / UTP

Pairing rule: every `REQ-ESC-*` has an `ATP-ESC-*` acceptance criterion at SYS.1; every `SYS-ESC-*` / `HAZ-ESC-*` has an `STP-ESC-*` system or fault-injection test; every `ARCH-ESC-*` has an `ITP-ESC-*` target-bus integration test; every `MOD-ESC-*` has a `UTP-ESC-*` unit test. All gates are *target* `**Status**: Approved` pending OEM HARA and HIL sign-off *(assumption)*.

| Level | ASPICE 4.1 / ISO 26262 work product | Development artifact ID | Paired test plan ID | Objective and pass gate | Status |
|---|---|---|---|---|---|
| `DOM` | SYS.1 extraction context; stakeholder requirements | `DOM-ESC-001` | `ATP-ESC-DOM-001` | UN R13 / R13-H / R155 regulatory acceptance on track and vehicle dynamics envelope | **Status**: Approved *(target)* |
| `SYS.1` | SYS.1 Extract System Requirements; HARA and Safety Goals `SG-CH-01/02` | `REQ-ESC-SYS1-001` | `ATP-ESC-SYS1-001` | Safety goals, Type-0 6.43 m/s², <= 0.6 s, ESC Sine with Dwell criteria | **Status**: Approved *(target)* |
| `SYS.2` | SYS.2 Analyze / SYS.3 Allocate; TSR, FTTI, safe state, FFI | `SYS-ESC-002` | `STP-ESC-SYS2-001` | Allocation to `ECU-CH-ESC`, FTTI 10–20 ms *(illustrative)*, isolation, fault-injection coverage | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3 hardware safety mechanisms | `HWE-ESC-001` | `STP-ESC-HWE-001` | Lockstep, dual-rail, valve current sense, IMU SPI monitoring, UN R10 / LV 124 | **Status**: Approved *(target)* |
| `SWE.1` | SWE.1 Specify Software Requirements; SSR | `REQ-ESC-SWE1-001` | `ITP-ESC-SWE1-001` | SSR plausibility, E2E, SecOC, Dem and safe-state behaviour | **Status**: Approved *(target)* |
| `SWE.2` | SWE.2 Design Software Architecture; SWC/RTE/VFB | `ARCH-ESC-002` | `ITP-ESC-SWE2-001` | 4-SWC partitioning, scheduling, port interfaces, AUTOSAR CP layers | **Status**: Approved *(target)* |
| `SWE.3` | SWE.3 Detail Software Design (repository convention) | `MOD-ESC-003` | `UTP-ESC-SWE3-001` | Runnables, state machines, debounce, dual-inverted safety storage | **Status**: Approved *(target)* |
| `SWE.4` | SWE.3 construction + SWE.4 Verify Software Units | `MOD-ESC-CODE-004` | `UTP-ESC-SWE4-001` | MISRA C:2025 / CERT C, static allocation, E2E and Dem guards | **Status**: Approved *(target)* |

```mermaid
flowchart LR
  DOM["DOM REQ ESC DOM 001"] -->|"ATP ESC DOM 001"| S1["SYS 1 REQ ESC SYS1 001"]
  S1 -->|"ATP ESC SYS1 001"| S2["SYS 2 SYS ESC 002"]
  S2 -->|"STP ESC SYS2 001"| HW["HWE HWE ESC 001"]
  HW -->|"STP ESC HWE 001"| SW1["SWE 1 REQ ESC SWE1 001"]
  SW1 -->|"ITP ESC SWE1 001"| SW2["SWE 2 ARCH ESC 002"]
  SW2 -->|"ITP ESC SWE2 001"| SW3["SWE 3 MOD ESC 003"]
  SW3 -->|"UTP ESC SWE3 001"| SW4["SWE 4 MOD ESC CODE 004"]
  SW4 -->|"UTP ESC SWE4 001"| REL["Release gate and trace closure"]
```

### 4.1 Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-ESC-001` | Vehicle shall achieve ABS full cycling, ESC yaw stabilisation and Type-0 6.43 m/s² braking | `REQ-CH-FUN-001`, `REQ-CH-PERF-001` | `ATP-ESC-SYS1-001` |
| `SYS.2` | `SYS2-ESC-001` | Allocate slip estimation to `SWC-CH-ESC-WSS` and pressure arbitration to `SWC-CH-ESC-MOD` | `REQ-CH-FUN-002` | `STP-ESC-SYS2-001` |
| `SWE.1` | `SWE1-ESC-001` | Compute wheel slip lambda = (v_ref - omega*R)/(v_ref), reference yaw rate and side-slip derivative | `REQ-ESC-FUN-001`, `REQ-ESC-FUN-002` | `ITP-ESC-SWE1-001` |
| `SWE.3` | `SWE3-ESC-001` | Implement alpha-beta slip filter, mu estimator and select-low/select-high ABS phase state machine | `MOD-CH-001` | `UTP-ESC-SWE3-001` |
| `SWE.4` | `SWE4-ESC-001` | Static fixed-point arrays, bounded loops, saturated arithmetic and dual-inverted valve enable word | `REQ-ESC-SAF-003` | `UTP-ESC-SWE4-001` |

### 4.2 Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `SYS1-ESC-SAF-001` | `SG-CH-01` prevent loss of service braking; `SG-CH-02` prevent unintended yaw torque | ASIL-D / 10–20 ms *(illustrative)* | `REQ-CH-SAF-001` | `ATP-ESC-SYS1-001` |
| `SYS.2` | `SYS2-ESC-SAF-001` | TSR: independent monitor core, dual rail, FFI, safe state to conventional hydraulic braking | ASIL-D / 10–20 ms *(illustrative)* | `REQ-ESC-SAF-001`, `REQ-ESC-SAF-002` | `STP-ESC-003`, `STP-ESC-004` |
| `SWE.1` | `SWE1-ESC-SAF-001` | SSR: E2E P04/P05 check, pedal divergence, yaw plausibility, valve feedback check before energise | ASIL-D / 5 ms *(illustrative)* | `REQ-ESC-SAF-003` | `ITP-ESC-003` |
| `SWE.3` | `SWE3-ESC-SAF-001` | Dual-inverted `enable`/`enable_inv` storage, independent monitor task, Dem report and lamp drive | ASIL-D / 5 ms *(illustrative)* | `MOD-CH-001` | `UTP-ESC-MON-001` |
| `SWE.4` | `SWE4-ESC-SAF-001` | Guarded actuation: `if ((enable == MAGIC) && (enable_inv == INV_MAGIC) && E2E_OK)` before PWM register write | ASIL-D | `REQ-ESC-SAF-003` | `UTP-ESC-SWE4-001` |

### 4.3 Non-Functional / Interface Chain

| Level | ID | Timing / interface / resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-ESC-NFR-001` | Worst-axle brake response <= 0.6 s and single-failure >= 5.15 m/s² | `REQ-ESC-PERF-001`, `REQ-ESC-PERF-004` | `ATP-ESC-001`, `ATP-ESC-003` |
| `SYS.2` | `SYS2-ESC-IF-001` | CAN FD chassis PDUs E2E P04/P05 + SecOC on ADAS safety channel; critical rail separation | `REQ-ESC-IF-001`, `REQ-ESC-SEC-002` | `STP-ESC-005`, `ITP-ESC-005` |
| `SWE.1` | `SWE1-ESC-NFR-001` | 2–5 ms modulation task, <= 10 ms estimation task, 25–35 % CPU load *(illustrative)* | `REQ-ESC-PERF-002` | `ITP-ESC-002` |
| `SWE.3` | `SWE3-ESC-IF-001` | RTE/VFB port scaling, little-endian byte order, timeout and E2E state per PDU | `REQ-ESC-IF-003` | `UTP-ESC-DIA-001` |
| `SWE.4` | `SWE4-ESC-IF-001` | No dynamic allocation, static const lookup for steering/yaw tables, bounded CRC loop | `REQ-ESC-IF-001` | `UTP-ESC-SWE4-001` |

### 4.4 Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| `DOM` | `DOM-ESC-001` | UN R13 / R13-H braking, ABS and ESC type approval; UN R155/R156 cyber and update governance | `REQ-CH-FUN-001`, protocol §2 | `ATP-ESC-DOM-001` |
| `SYS.1` | `SYS1-ESC-HW-001` | Dedicated `SAFETY-ISLAND` ECU with four wheel-speed inputs and 4+4 solenoid channels | `G1`, `ECU-CH-ESC` | `ATP-ESC-SYS1-001` |
| `SYS.2` | `SYS2-ESC-HW-001` | HW/SW allocation: SOLdriver ASIC, dual pressure sensor ADC, IMU SPI, HSM, independent watchdog | `REQ-ESC-SAF-002`, `REQ-ESC-ENV-003` | `STP-ESC-HWE-001` |
| `HWE.1` | `HWE1-ESC-001` | Wheel-speed current-mode inputs with open/short detection; valve drivers with current feedback and flyback clamp | `REQ-ESC-ENV-001` | `STP-ESC-008`, `STP-ESC-003` |
| `HWE.2` | `HWE2-ESC-001` | Dual-rail power, eFuse isolation, load-dump clamp, lockstep core pair and hardware watchdog | `REQ-ESC-SAF-002`, `REQ-ESC-ENV-002` | `STP-ESC-009` |
| `HWE.3` | `HWE3-ESC-001` | UN R10 EMC layout, thermal derate sensor and passive hydraulic fallback preservation | `REQ-ESC-ENV-001`, `REQ-ESC-ENV-004` | `ATP-ESC-007` |

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (WSS driver, SOL/Pump driver, IMU/SAS driver) -> Microcontroller Drivers (ADC, PWM, SPI, CAN FD, GPT). Four ASIL-D SWCs are derived below; the mapping to the D2 ancestor SWCs is explicit in the inventory table.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    WSS["SWC CH ESC WSS wheel speed and slip estimation"]
    MOD["SWC CH ESC MOD ABS TCS ESC pressure modulation"]
    MON["SWC CH ESC MON safety monitor and fallback"]
    DIA["SWC CH ESC DIA E2E diagnostics and calibration"]
  end
  subgraph RTE["RTE and VFB"]
    E2ET["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM calibration and variant coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    WSSD["WSS pulse and current sense driver"]
    SOL["Solenoid and pump driver with current feedback"]
    IMUD["IMU SPI and SAS CAN driver"]
    CANFD["CAN FD driver"]
  end
  DIA <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> WSS
  VFB <--> MOD
  VFB <--> MON
  VFB <--> DIA
  WSS -->|"omega and slip"| MOD
  MOD -->|"raw valve and pump request"| MON
  MON -->|"guarded enable and PWM"| SOL
  WSSD --> WSS
  IMUD --> DIA
  CANFD --> DIA
  DEM <--> MON
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> DIA
  WDG --> MON
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-ESC-WSS` | Wheel-speed & slip estimation, reference speed, mu and IMU plausibility | `SWC-CH-ESC-YAW` (sensor preprocessing) | ASIL-D | `Task_Est` 5 ms (pulse ISR 1 ms) | 1.2 ms |
| `SWC-CH-ESC-MOD` | ABS/TCS/ESC/HSA pressure modulation, valve phase allocation, torque-limit arbitration | `SWC-CH-ESC-PRES`, `SWC-CH-ESC-STAB` (control law) | ASIL-D | `Task_Ctrl` 2–5 ms | 1.8 ms |
| `SWC-CH-ESC-MON` | Independent safety monitor, dual-inverted enable gate, fallback and warning | `SWC-CH-ESC-STAB` (safety gate) | ASIL-D | `Task_Mon` 5 ms on lockstep monitor core | 0.8 ms |
| `SWC-CH-ESC-DIA` | E2E/SecOC port supervision, UDS/DoIP, Dem events, calibration and signed variant coding | `SWC-CH-ESC-E2E` | ASIL-D / SEC | `Task_Dia` 10 ms + event-triggered UDS | 0.7 ms |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-CH-ESC-WSS` — Wheel-Speed and Slip Estimation

**Purpose:** convert four wheel-speed pulse trains into wheel angular velocities, select a plausibilised reference vehicle speed, estimate per-wheel slip and road adhesion coefficient, and pre-validate IMU yaw rate, lateral/longitudinal acceleration and steering angle for the control law. UN R13-H Annex 6 §4.1.1 sensor-anomaly detection by 10 km/h (15 km/h delayed for non-rotating wheel) is a direct acceptance driver.

```mermaid
flowchart LR
  P1["WSS FL pulse count"] --> F1["Period and tooth debounce"]
  P2["WSS FR pulse count"] --> F1
  P3["WSS RL pulse count"] --> F1
  P4["WSS RR pulse count"] --> F1
  F1 --> OMEGA["Four wheel omega rad/s"]
  OMEGA --> PLAUS["Wheel plausibility and reference speed select high"]
  PLAUS --> SLIP["Slip lambda and wheel acceleration"]
  PLAUS --> MU["Road mu estimator"]
  IMU["Yaw rate and accel SPI"] --> IMUP["IMU offset and rate plausibility"]
  SAS["Steering angle"] --> YAWREF["Desired yaw rate model"]
  OMEGA --> YAWREF
  MU --> YAWREF
  YAWREF --> YAWERR["Yaw error and side slip derivative"]
  SLIP --> OUT1["Port CH_WSS_1..4 and CH_ESC_Slip"]
  YAWERR --> OUT2["Port CH_IMU_YawRate and CH_ESC_YawErr"]
  IMUP --> OUT3["Port CH_ESC_SensorState"]
```

```mermaid
flowchart TD
  START["5 ms estimation runnable"] --> TOOTH{"Pulse period within max tooth gap"}
  TOOTH -->|"NO"| OPEN["Open or short suspect start debounce"]
  OPEN --> DB{"Fault persistent over calibration debounce"}
  DB -->|"YES"| DTC["Set wheel speed DTC and exclude wheel"]
  DB -->|"NO"| START
  TOOTH -->|"YES"| OMEGA["Compute omega and wheel accel"]
  OMEGA --> REF{"All 4 wheels plausible"}
  REF -->|"YES"| SEL["Reference speed = max wheel speed"]
  REF -->|"NO"| FALL["Reference speed = IMU longitudinal accel integration plus remaining wheels"]
  SEL --> SLIP["Slip lambda per wheel"]
  FALL --> SLIP
  SLIP --> YAW{"Yaw rate vs desired yaw within threshold"}
  YAW -->|"NO"| FLAG["Set ESC yaw error flag"]
  YAW -->|"YES"| CLEAR["Clear yaw error flag"]
  DTC --> SAFEOUT["Publish degraded sensor state to MOD and MON"]
  FLAG --> SAFEOUT
  CLEAR --> SAFEOUT
```

```mermaid
sequenceDiagram
  autonumber
  participant ISR as WSS pulse ISR
  participant WSS as SWC CH ESC WSS
  participant DIA as SWC CH ESC DIA
  participant MOD as SWC CH ESC MOD
  participant MON as SWC CH ESC MON
  ISR->>WSS: Capture 4 wheel pulse timestamps
  WSS->>WSS: Compute omega with 1 ms debounce
  WSS->>DIA: Request IMU P04 and SAS P05 E2E status
  DIA-->>WSS: Valid yaw rate steering angle and pedal channels
  WSS->>WSS: Reference speed slip and desired yaw model
  WSS->>MOD: CH_WSS_1..4 CH_ESC_Slip CH_ESC_YawErr
  WSS->>MON: Sensor plausibility bitfield
  Note over ISR,MON: Inject single wheel open circuit fault
  ISR-->>WSS: Zero pulses for 60 ms threshold illustrative
  WSS->>DIA: Dem event C0035 plus freeze frame
  WSS->>MON: Sensor degraded state
  MON->>MOD: Limit ABS to remaining 3 wheels and keep service brake
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> VALID: Four wheel pulse trains plausible
  INIT --> DEGRADED: Single channel open or short at IG_ON
  VALID --> ABS_CYCLING: Wheel slip above ABS limit
  VALID --> ESC_DEVIATION: Yaw error above ESC limit
  ABS_CYCLING --> VALID: Slip cleared
  ESC_DEVIATION --> VALID: Yaw converged
  VALID --> DEGRADED: Single wheel anomaly confirmed after debounce
  DEGRADED --> VALID: Sensor recovers for calibration debounce
  DEGRADED --> SAFE_EST: Two or more channels implausible or IMU fault
  SAFE_EST --> VALID: Authenticated repair and self test pass
  SAFE_EST --> SERVICE: Ignition cycle with persisted fault
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_WSS_Pulse_1..4` | Hall/inductive pulse period, 1 ms ISR *(illustrative)* | Current-mode open/short detection | 1 ms *(illustrative)* |
| In | `CH_IMU_YawRate`, `CH_IMU_Ay`, `CH_IMU_Ax` | deg/s, m/s² | E2E P04 via `SWC-CH-ESC-DIA` | 2–5 ms *(illustrative)* |
| In | `CH_SAS_Angle`, `CH_PED_Demand_a/b` | deg, m/s² | E2E P05, dual-channel divergence > 10 % / 30 ms *(illustrative)* | 5 ms *(illustrative)* |
| Out | `CH_WSS_1..4`, `CH_ESC_Slip_1..4`, `CH_ESC_RefSpeed` | rad/s, ratio, m/s | Internal ASIL-D VFB | 5 ms *(illustrative)* |
| Out | `CH_ESC_YawErr`, `CH_ESC_MuEst`, `CH_ESC_SensorState` | deg/s, ratio, bitfield | Internal ASIL-D VFB -> `MON` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Est` 5 ms *(illustrative)*, WCET 1.2 ms *(illustrative)*; calibration vectors: wheel radius `R_w` (m), pole tooth count, slip trigger lambda threshold, wheel-acceleration threshold, ABS low-speed inhibit 15 km/h *(illustrative)*, ESC enable > 20 km/h (sourced UN R13-H Annex 9 Part A 2.2.2), yaw-rate offset learn, sensor-anomaly debounce 60 ms *(illustrative)*; all calibration stored in NvM with signature and variant binding.

**Failure modes and DTC / UDS** *(all hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Wheel-speed sensor open or short | Pulse timeout / current out of range | Exclude wheel, ABS degraded to remaining wheels, yellow warning | `C0035`–`C0050` per corner, `0x19` freeze frame |
| Wheel-speed plausibility / diameter mismatch | Reference speed divergence > 20 % *(illustrative)* for > 100 ms *(illustrative)* | Disable ESC yaw model, retain ABS and base braking | `C0055`, `U0300` calibration mismatch |
| IMU yaw-rate offset / SPI E2E failure | Offset > threshold or CRC/counter fail | Disable ESC stability intervention, retain ABS | `C1145`, `U0100` lost comm |
| Pedal dual-channel divergence | `> 10 %` for `> 30 ms` *(illustrative)* | Conservative demand = min channel, diagnose | `C1090`, `P0571` *(illustrative)* |

### 6.2 `SWC-CH-ESC-MOD` — ABS / TCS / ESC Pressure Modulation

**Purpose:** arbitrate driver, ABS, TCS, ESC and HSA pressure demands; compute target per-wheel pressure with a select-low/select-high and individual-wheel braking allocator; translate into inlet/outlet solenoid valve duty cycles and pump motor commands; enforce adhesion utilisation epsilon >= 0.75 and full cycling without single-pulse modulation (UN R13-H Annex 6).

```mermaid
flowchart LR
  PED["PED demand m/s2"] --> ARB["Authority arbiter"]
  SLIP["Wheel slip and mu"] --> ABS["ABS slip controller"]
  YAW["Yaw error and side slip"] --> ESC["ESC yaw moment controller"]
  TCS["Drive wheel slip"] --> TCSL["TCS torque and brake controller"]
  HSA["Grade and standstill"] --> HSAH["HSA hold controller"]
  ABS --> ARB
  ESC --> ARB
  TCSL --> ARB
  HSAH --> ARB
  PED --> ARB
  ARB --> PTARGET["Four wheel pressure targets bar"]
  PTARGET --> VALVE["Valve phase and duty allocator"]
  VALVE --> PUMP["Pump and isolation command"]
  PTARGET --> TORQUE["CH_VDC_TorqueLimit Nm"]
  VALVE --> MONOUT["Raw actuation request to MON"]
  PUMP --> MONOUT
```

```mermaid
flowchart TD
  EN["2 to 5 ms modulation runnable"] --> ARM{"ESC enabled speed >= 20 km/h and not reverse"}
  ARM -->|"NO"| BASE["Pass through pedal pressure only"]
  ARM -->|"YES"| ABSCHK{"Any wheel slip above ABS ceiling"}
  ABSCHK -->|"YES"| PHASE{"Slip trend"}
  PHASE -->|"Increasing slip"| DUMP["Outlet open inlet closed DUMP"]
  PHASE -->|"Near target slip"| HOLD["Both valves closed HOLD"]
  PHASE -->|"Decreasing slip"| BUILD["Inlet open outlet closed BUILD"]
  ABSCHK -->|"NO"| YAWCHK{"Yaw error above deadband"}
  YAWCHK -->|"YES"| OVER{"Oversteer or understeer"}
  OVER -->|"Oversteer"| OS["Brake outer front wheel and release inner rear"]
  OVER -->|"Understeer"| US["Brake inner rear wheel and request torque truncation"]
  YAWCHK -->|"NO"| NORM["Graduated service BUILD and pressure hold"]
  DUMP --> PUMPCHK{"Pump pressure below accumulator target"}
  HOLD --> PUMPCHK
  BUILD --> PUMPCHK
  OS --> PUMPCHK
  US --> PUMPCHK
  PUMPCHK -->|"YES"| PUMPON["Run return pump within thermal duty"]
  PUMPCHK -->|"NO"| PUMPOFF["Pump off"]
  PUMPON --> GATE["Request MON guarded enable"]
  PUMPOFF --> GATE
  NORM --> GATE
  BASE --> GATE
```

```mermaid
sequenceDiagram
  autonumber
  participant WSS as SWC CH ESC WSS
  participant MOD as SWC CH ESC MOD
  participant MON as SWC CH ESC MON
  participant HYD as Hydraulic modulator valves
  participant VCU as ECU PT VCU
  WSS->>MOD: Wheel slip FL high and yaw error within deadband
  MOD->>MOD: Select ABS phase DUMP for FL
  MOD->>MON: Request outlet FL open and inlet FL closed
  MON->>MON: Check dual inverted enable and pedal plausibility
  MON->>HYD: Guarded PWM outlet FL and inlet FL hold
  HYD-->>WSS: Wheel acceleration recovers via pressure feedback
  WSS->>MOD: Slip falling below target
  MOD->>MON: Request HOLD then BUILD phase
  MON->>HYD: Guarded valve transition with current feedback
  MOD->>VCU: CH_VDC_TorqueLimit when ESC understeer active
  VCU-->>MOD: Truncated drive torque acknowledged
  MON-->>MOD: Valve current deviation fault if feedback mismatch
```

```mermaid
stateDiagram-v2
  [*] --> PASSIVE
  PASSIVE --> BUILD: Pedal demand above zero
  BUILD --> HOLD: Target pressure reached
  HOLD --> DUMP: Wheel slip above ABS ceiling
  DUMP --> HOLD: Slip falling toward target
  HOLD --> BUILD: Slip below target
  BUILD --> ESC_DIFF: Yaw error above ESC deadband
  ESC_DIFF --> BUILD: Yaw converged
  DUMP --> PUMP_RUN: Accumulator low
  PUMP_RUN --> HOLD: Accumulator charged or thermal derate
  BUILD --> HSA_HOLD: Grade standstill and launch release pending
  HSA_HOLD --> BUILD: Launch torque hysteresis met
  PASSIVE --> SAFE_PASSIVE: MON gate denied
  BUILD --> SAFE_PASSIVE: MON gate denied
  DUMP --> SAFE_PASSIVE: MON gate denied
  SAFE_PASSIVE --> PASSIVE: Fault cleared and ignition cycle
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_ESC_Slip_1..4`, `CH_ESC_YawErr`, `CH_ESC_RefSpeed`, `CH_ESC_MuEst` | ratio, deg/s, m/s | Internal VFB from `WSS` | 5 ms *(illustrative)* |
| In | `CH_PED_Demand_a/b`, `CA_AEB_DecelReq` | m/s² | E2E P05 / P04 + SecOC via `DIA` | 5 ms *(illustrative)* |
| In | `CH_HSA_GradeEst`, `CH_HSA_ReleaseOk` | %, bool | Internal VFB / `ECU-CH-HSA` | 10 ms *(illustrative)* |
| Out | `CH_ESC_RawValveReq_1..8`, `CH_ESC_PumpReq` | duty %, bool | Internal VFB -> `MON` | 2–5 ms *(illustrative)* |
| Out | `CH_ESC_PressureCmd`, `CH_VDC_TorqueLimit`, `CH_ESC_ActiveFlags` | bar, Nm, bitfield | E2E P05/P04 via `DIA` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Ctrl` 2–5 ms *(illustrative)*, WCET 1.8 ms *(illustrative)*; calibration: ABS slip threshold lambda_T *(illustrative)*, pressure build/dump gradients (bar/ms) *(illustrative)*, ESC yaw deadband and yaw-moment gain, understeer/oversteer selection map, select-low/select-high mode per variant, pump duty thermal derate table at 105 C *(illustrative)*, HSA release hysteresis *(illustrative)*. Type-0 6.43 m/s² and <= 0.6 s response are sourced acceptance targets, not calibration constants.

**Failure modes and DTC / UDS** *(hex codes illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Inlet/outlet valve stuck open or closed | Valve current feedback vs commanded duty, pressure sensor deviation | Disable ABS/ESC on affected circuit; retain conventional braking; yellow warning | `C1070`–`C1099` circuit-specific, `0x31` valve self-test |
| Pump motor overcurrent or stall | Current sense and pump speed / pressure rise | Pump off, limit repeated cycling, retain base braking | `C1095`, thermal derate snapshot |
| Pressure sensor implausibility | Dual sensor delta > threshold *(illustrative)* | Fall back to pedal-pressure model, disable ESC torque bias | `C0060`, `C0065` |
| ESC yaw authority conflict with ADAS request | `MON` plausibility rejection | Cancel ADAS request, keep driver braking, report security/safety event | `C1A10` *(illustrative)*, `0x19` |

### 6.3 `SWC-CH-ESC-MON` — Safety Monitor and Fallback

**Purpose:** run an independent monitor path on the lockstep/secondary core that verifies `WSS` sensor plausibility, `MOD` pressure request vs pedal demand and yaw-moment direction, E2E/SecOC status, watchdog and supply health; gate every solenoid and pump enable with dual-inverted storage; and drive the regulated yellow warning plus safe-state transition. This SWC is the primary technical-safety mechanism for `SG-CH-01` / `SG-CH-02`.

```mermaid
flowchart LR
  WSS["WSS sensor state"] --> CHK["Independent plausibility checks"]
  MOD["MOD raw valve request"] --> CHK
  DIA["DIA E2E SecOC and supply status"] --> CHK
  WDG["WdgM alive supervision"] --> CHK
  CURRENT["Valve and pump current feedback"] --> CHK
  CHK --> DEC{"All ASIL D gates pass"}
  DEC -->|"YES"| DUAL["Dual inverted enable magic word"]
  DEC -->|"NO"| SAFE["De energise valves and pump"]
  DUAL --> DRV["Guarded PWM output enable"]
  SAFE --> FALL["Conventional hydraulic braking retained"]
  SAFE --> WARN["Yellow ABS ESC warning and Dem freeze frame"]
  FALL --> DRV
```

```mermaid
flowchart TD
  TOP["5 ms monitor runnable"] --> E2E{"E2E CRC counter and Data ID OK"}
  E2E -->|"NO"| FAIL["Set safe state"]
  E2E -->|"YES"| WDG{"WdgM and lockstep OK"}
  WDG -->|"NO"| FAIL
  WDG -->|"YES"| PED{"Dual pedal divergence within limit"}
  PED -->|"NO"| FAIL
  PED -->|"YES"| YAW{"ESC pressure direction reduces yaw error"}
  YAW -->|"NO"| FAIL
  YAW -->|"YES"| CUR{"Valve current within expected window"}
  CUR -->|"NO"| FAIL
  CUR -->|"YES"| THERM{"Pump thermal derate active"}
  THERM -->|"YES"| LIMIT["Inhibit pump, retain normal ABS valve control"]
  THERM -->|"NO"| PASS["Write enable=0xA55A and enable_inv=0x5AA5"]
  LIMIT --> PASS
  FAIL --> CLEAR["Write safe state and clear both enable words"]
  PASS --> OUT["Release guarded PWM to solenoid drivers"]
  CLEAR --> DEM["Dem event and yellow warning lamp"]
```

```mermaid
sequenceDiagram
  autonumber
  participant SENS as Sensors and E2E
  participant WSS as SWC CH ESC WSS
  participant MOD as SWC CH ESC MOD
  participant MON as SWC CH ESC MON
  participant DIA as SWC CH ESC DIA
  participant DRV as Solenoid drivers
  WSS->>MOD: Slip and yaw error
  MOD->>MON: Raw valve and pump request
  SENS->>DIA: E2E protected PDU
  DIA->>MON: E2E status and SecOC status
  MON->>MON: Independent yaw direction and pedal plausibility check
  MON->>DRV: Dual inverted enable plus guarded PWM
  DRV-->>MON: Valve current feedback
  Note over SENS,DRV: Inject yaw IMU CRC error and loss of SecOC freshness
  DIA->>MON: E2E FAIL and SecOC FAIL
  MON->>DRV: Clear enable words and de energise valves
  MON->>DIA: Request Dem C1145 and yellow warning
  DIA->>DIA: Freeze frame and EDR safety snapshot
  Note over MON,DRV: Driver pedal remains mechanically or hydraulically connected
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARMED: Power on self test and E2E healthy
  INIT --> DEGRADED: Self test failure
  ARMED --> MONITORING: Guarded hydraulic modulation enabled
  MONITORING --> MONITORING: Dual inverted enable word refreshed each cycle
  MONITORING --> DEGRADED: Sensor or E2E fault detected within FTTI
  MONITORING --> SAFE_STATE: Valve current or yaw direction fault
  DEGRADED --> MONITORING: Fault cleared and diagnostic reset pass
  DEGRADED --> SAFE_STATE: Second independent fault
  SAFE_STATE --> SERVICE: Fault confirmed and workshop repair
  SERVICE --> INIT: Authenticated repair and ignition cycle
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_ESC_RawValveReq_1..8`, `CH_ESC_PumpReq` | duty %, bool | Internal VFB from `MOD` | 2–5 ms *(illustrative)* |
| In | `CH_ESC_SensorState`, `CH_E2E_Status`, `CH_SecOC_Status`, `CH_Pwr_Status` | bitfields | From `WSS` / `DIA` / HW | 5 ms *(illustrative)* |
| In | `CH_ValveCurrent_1..8`, `CH_PumpCurrent`, `WdgM_Mode` | A, enum | MCAL ADC / WdgM | 1–5 ms *(illustrative)* |
| Out | `CH_ESC_Enable`, `CH_ESC_EnableInv`, `CH_ESC_PWM_1..8` | 0xA55A / 0x5AA5, duty % | Dual-inverted storage + hardware monitor | 2–5 ms *(illustrative)* |
| Out | `CH_ESC_WarningLamp`, `CH_ESC_SafeState`, `CH_Dem_EventReq` | bool, enum, event | Dem/FiM via `DIA` | Event / 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Mon` 5 ms on independent monitor core *(illustrative)*, WCET 0.8 ms *(illustrative)*; watchdog alive/timeout window 10–20 ms *(illustrative)*; valve current window and current-sense debounce *(illustrative)*; yaw-direction plausibility gain margins *(illustrative)*; warning-lamp activation obeying UN R13-H Annex 6 §4.1.

**Failure modes and DTC / UDS** *(hex codes illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Monitor core / lockstep mismatch | Hardware lockstep and WdgM | Hardware reset, valves de-energised, passive hydraulic braking | `B1342` ECU internal fault |
| E2E or SecOC integrity violation on ADAS channel | CRC/counter/Data ID or MAC/freshness fail | Cancel ADAS request, keep ESC active for driver braking | `U0100`, `U0121`, `C1A10` *(illustrative)* |
| Supply undervoltage / eFuse trip | Rail supervision | Fail-silent modulation, yellow warning, preserve critical feed to backup path | `C1A00` *(illustrative)*, `0x19` |
| Valve current feedback mismatch | Current window violation > debounce | De-energise affected circuit, conventional braking | `C1070`–`C1099` |

### 6.4 `SWC-CH-ESC-DIA` — E2E, Diagnostics and Calibration Gateway

**Purpose:** terminate RTE/VFB E2E Transformer and SecOC PDU checks, translate UDS ISO 14229-1 requests (over CAN FD and DoIP via gateway), manage Dem/FiM event reporting, store signed calibration and variant coding in NvM, report RXSWIN, and enforce diagnostic authentication and workshop safing interlocks.

```mermaid
flowchart LR
  CAN["CAN FD PDUs WSS IMU SAS PED CA VDC"] --> E2E["E2E P04 P05 Check and Protect"]
  E2E --> SEC["SecOC MAC and freshness verification"]
  SEC --> PORT["RTE VFB port status"]
  UDS["Dcm UDS 0x10 0x19 0x22 0x27 0x28 0x29 0x2E 0x31"] --> AUTH["0x27 0x29 authentication and safing"]
  AUTH --> ROUTE["DID RID and routine dispatch"]
  ROUTE --> NVM["NvM signed calibration and variant coding"]
  ROUTE --> DEM["Dem and FiM events and freeze frames"]
  ROUTE --> RID["0x31 valve self test and sensor offset learn"]
  PORT --> MON["E2E and SecOC status to MON"]
  DEM --> LAMP["Warning lamp and EDR snapshot"]
  NVM --> VARIANT["VAR CEV 001 PSUV 001 CVAN 001"]
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester
  participant GW as Gateway DoIP ISO 13400
  participant DIA as SWC CH ESC DIA
  participant MON as SWC CH ESC MON
  participant NVM as NvM and HSM
  participant DEM as Dem and Dcm
  TST->>GW: UDS 0x22 read RXSWIN and part number DID
  GW->>DIA: Routed UDS request
  DIA->>NVM: Read signed RXSWIN DID
  DIA-->>TST: Positive response with RXSWIN
  TST->>DIA: UDS 0x2E write calibration dataset
  DIA->>MON: Query ABS_ACTIVE ESC_ACTIVE HSA_HOLD
  MON-->>DIA: Standstill and no active intervention
  DIA->>NVM: Verify HSM signature and variant binding
  alt Signature valid and safing satisfied
    DIA->>NVM: Commit A slot calibration
    DIA-->>TST: 0x2E positive response
  else Signature invalid or intervention active
    DIA-->>TST: 0x31 conditionsNotCorrect or 0x33 securityAccessDenied
    DIA->>DEM: Log security event
  end
  TST->>DIA: UDS 0x31 RoutineControl valve self test
  DIA->>MON: Request guarded isolated valve test
  MON-->>DIA: Test result and current feedback
  DEM-->>TST: 0x19 DTC and freeze frame readout
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD / SecOC PDUs from `WSS`, `IMU`, `SAS`, `PED`, `CA`, `VDC` | AUTOSAR PDU, little-endian | E2E P04/P05 + SecOC MAC/freshness | 2–10 ms *(illustrative)* |
| In | UDS requests `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` | ISO 14229-1 | `0x27`/`0x29` auth + conditions check | Event |
| Out | `CH_E2E_Status`, `CH_SecOC_Status`, `CH_ESC_SensorState` | bitfields | To `WSS` / `MON` | 5 ms *(illustrative)* |
| Out | `CH_Dem_EventReq`, `CH_WarningLamp`, `CH_RXSWIN` | event, bool, string | To `MON`, `ECU-SY-EDR`, gateway | Event / on request |

**Scheduling & calibration:** `Task_Dia` 10 ms *(illustrative)* plus event-triggered UDS handler; E2E MaxDeltaCounter per PDU *(illustrative, bound to bus cycle)*; SecOC freshness resynchronisation policy *(assumption)*; calibration signature public-key hash stored in HSM; OTA activation blocked while `ABS_ACTIVE` / `ESC_ACTIVE` / `HSA_HOLD` (`REQ-ESC-SEC-004`).

**Failure modes and DTC / UDS** *(hex codes illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E CRC / counter / timeout | AUTOSAR E2E Check status | PDU discarded; `MON` degrades affected function | `U0100`, `U0121`, `U0140` |
| SecOC MAC or freshness failure | SecOC verify status | Cancel ADAS request; security event log | `U1A00` *(illustrative)*, `0x29` event |
| Unsigned or mismatched calibration / variant coding | HSM signature and variant hash at boot | Refuse modulation enable, retain passive braking | `U0300`, NRC `0x33` / `0x22` |
| Lost communication with IMU or SAS | Timeout supervision | ESC disabled, ABS and base braking retained | `U0121`, `U0100` |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant PED as ECU CH PED
  participant WSS as SWC CH ESC WSS
  participant MOD as SWC CH ESC MOD
  participant MON as SWC CH ESC MON
  participant DIA as SWC CH ESC DIA
  participant HYD as Hydraulic modulator
  DRV->>PED: Apply brake pedal demand
  PED->>DIA: Dual demand E2E P05
  DIA->>WSS: Validated pedal channels and IMU status
  WSS->>MOD: Wheel slip and yaw error
  MOD->>MON: Differential pressure and pump request
  MON->>HYD: Guarded valve enable and PWM
  Note over WSS,HYD: Inject rear-right wheel speed sensor open plus IMU E2E CRC fault
  WSS->>DIA: Dem C0050 after 60 ms debounce threshold illustrative
  DIA->>MON: E2E FAIL on IMU P04
  MON->>HYD: Clear enable words and de energise valves within FTTI
  MON->>DIA: Request yellow ABS ESC warning and freeze frame
  DIA-->>DRV: Yellow warning lamp via cluster gateway
  HYD-->>DRV: Conventional hydraulic braking retained at >= 5.15 m/s2
  Note over MON,DIA: Ignition cycle and authenticated workshop repair
  DIA->>WSS: E2E healthy and sensor replaced confirmation
  WSS->>MOD: Four wheel plausibility restored
  MOD->>MON: Nominal modulation request
  MON->>HYD: Re enable guarded valves after self test
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`ESC_Mon_Gate`):** ports `RawValveReq[8]`, `SensorStateBitfield`, `E2EStatus`, `ValveCurrent[8]`, `PedalDemand_a/b`; runnable `RE_MonGate_5ms`; internal data `uint16 enable_word`, `uint16 enable_inv_word`, `uint16 dem_bitmask`; return codes `ESC_OK (0)`, `ESC_NOT_OK (1)`, `ESC_DEGRADED (2)`; error handling = clear both enable words, request Dem event, set safe-state flag; no dynamic allocation and all loops bounded by compile-time constant `ESC_NUM_VALVES`.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, dual-inverted safety storage, E2E and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Esc_Types.h"

#define ESC_NUM_VALVES          (8U)
#define ESC_ENABLE_MAGIC        (0xA55AU)
#define ESC_ENABLE_INVERSE      (0x5AA5U)
#define ESC_OK                  (0U)
#define ESC_NOT_OK              (1U)

static uint16 Esc_EnableWord;
static uint16 Esc_EnableInvWord;

static void Esc_ClearEnable(void)
{
    Esc_EnableWord = 0U;
    Esc_EnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Esc_MonGate_5ms(const Esc_RawReqType *req,
                      const Esc_PlhType *plh,
                      uint16 e2e_status,
                      const uint16 valve_current[ESC_NUM_VALVES])
{
    uint8 idx;
    uint8 ret = ESC_OK;

    if ((req == NULL_PTR) || (plh == NULL_PTR) || (valve_current == NULL_PTR)) {
        Esc_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ESC_B1342, DEM_EVENT_STATUS_FAILED);
        return ESC_NOT_OK;
    }
    if (e2e_status != E2E_OK) {
        Esc_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ESC_E2E, DEM_EVENT_STATUS_FAILED);
        return ESC_NOT_OK;
    }
    if (plh->SensorState != ESC_SENSORS_OK) {
        Esc_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ESC_SENSOR, DEM_EVENT_STATUS_FAILED);
        return ESC_DEGRADED;
    }
    for (idx = 0U; idx < ESC_NUM_VALVES; ++idx) {
        if (req->ValveDuty[idx] > ESC_DUTY_MAX) {
            ret = ESC_NOT_OK;
            break;
        }
        if (valve_current[idx] > ESC_CURRENT_MAX) {
            ret = ESC_NOT_OK;
            break;
        }
    }
    if (ret == ESC_OK) {
        Esc_EnableWord = ESC_ENABLE_MAGIC;
        Esc_EnableInvWord = ESC_ENABLE_INVERSE;
    } else {
        Esc_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ESC_VALVE, DEM_EVENT_STATUS_FAILED);
    }
    return ret;
}
```

---

## Reality Cross-Check

- **Regulatory annex numbering matters.** The D2 domain derivation cites "UN R13-H Annex 4 (ESC)", but the consolidated UN R13-H text places ESC functional and Sine with Dwell performance requirements in **Annex 9 Part A** (Annex 4 covers energy sources and energy storage devices, Annex 6 covers ABS) ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26). This dossier uses Annex 9 Part A for ESC and Annex 6 for ABS; the D2 domain page `domains/02-chassis-braking-dynamics.md` has been corrected to Annex 9 Part A (ESC) and Annex 6 (ABS).
- **ESC is defined by observable behaviour, not by a supplier algorithm.** UN R13-H §2.25 requires direct yaw-rate measurement, estimated side-slip or its derivative, steering-input monitoring, individual left/right wheel torque control and propulsion-torque modification; Annex 9 Part A 2.2 deliberately excludes operation below 20 km/h, reverse, driver disable and the first <= 2 minutes of start-up plausibility checks ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), accessed 2026-12-26). Sine with Dwell yaw-rate ratios <= 35 % at T0+1 and <= 20 % at T0+1.75 plus lateral displacement >= 1.83 m (GVM <= 3500 kg) are type-approval gates that a pure simulation-only SWC argument cannot bypass without the approved simulator route.
- **ABS degraded performance is a hard numeric floor, not a design preference.** A single electrical failure affecting ABS only must still deliver >= 80 % of Type-0 performance (5.15 m/s², stopping distance 0.1 v + 0.0075 v²) with a specific yellow optical warning; sensor anomalies must be detected by 10 km/h, or 15 km/h when non-rotation delays verification ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26). This constrains the `MON` fallback: it may disable modulation but must never de-energise the conventional hydraulic braking path.
- **ASIL-D numbers are item-level targets, not automatic decomposition credit.** ISO 26262-5:2018 defines PMHF, SPFM and LFM evaluation at hardware level (ASIL-D targets < 10 FIT / 10^-8 h, >= 99 % SPFM, >= 90 % LFM as published in public summaries of the standard); ISO 26262-9:2018 governs ASIL-oriented and safety-oriented analyses including decomposition and dependent failures ([ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-5:2018 ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26). Claiming `B(D)+B(D)` between primary ESC and backup braking requires proven independence of supply, clock, bus and actuator path; it is not granted by architecture diagrams alone.
- **AUTOSAR E2E profile selection is a real design choice with different header costs.** Profile 5 uses 16-bit CRC (polynomial 0x1021), 8-bit counter and implicitly transmitted 16-bit Data ID; Profile 4 uses 32-bit CRC (CRC32P4, 0x1F4ACFB13), 16-bit counter, 16-bit length and explicitly transmitted 32-bit Data ID — all with little-endian encoding and MaxDeltaCounter supervision ([AUTOSAR E2E Protocol Specification R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-26). The domain baseline's "E2E P04" for `ECU-CH-ESC` is consistent for IMU/ADAS PDUs, while wheel-speed/pedal PDUs may use P05; exact profile per PDU remains an open integration contract.
- **Packaging consolidation does not remove the functional ID.** `VAR-CEV-001` and `VAR-CVAN-001` may merge `ABS`+`ESC`+`TCS`+`HSA` into `ECU-CH-EBCM`, but safety goals, DTC ownership and `ATP`/`STP` coverage must remain bound to `ECU-CH-ESC` so no `Implements` trace is lost ([D2 domain derivation §6](../domains/02-chassis-braking-dynamics.md), accessed 2026-12-26).

## References

1. ISO 26262-5:2018 — Road vehicles, functional safety, Part 5: Product development at the hardware level (PMHF, SPFM, LFM, random hardware failure evaluation) — [iso.org](https://www.iso.org/standard/68387.html), [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf) — accessed 2026-12-26.
2. ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses (decomposition, dependent failures) — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
3. UN Regulation No. 13-H — Uniform provisions concerning the approval of passenger cars with regard to braking, consolidated 2026/502 (Type-0 6.43 m/s², <= 0.6 s response, Annex 6 ABS full cycling, epsilon >= 0.75, single-failure 5.15 m/s², 10/15 km/h anomaly detection, UN R10 EMC) — [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) — accessed 2026-12-26.
4. UN Regulation No. 13-H — 2015 consolidated text (§2.25 ESC definition; Annex 9 Part A functional and Sine with Dwell performance criteria) — [EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29) — accessed 2026-12-26.
5. AUTOSAR — E2E Protocol Specification R22-11 (Profile 4 and Profile 5 control fields, CRC polynomials, counters, Data ID, byte order) — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
6. AUTOSAR — Specification of SW-C End-to-End Communication Protection Library, CP R26-11 (E2E_P04ConfigType, E2E_P05ConfigType, MaxDeltaCounter) — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) — accessed 2026-12-26.
7. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html) — accessed 2026-12-26; UNECE UN R155 / UN R156 — [unece.org vehicle regulations](https://unece.org/transport/vehicle-regulations), [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
8. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html?browse=tc) — accessed 2026-12-26.
9. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA and item-level safety goals `SG-CH-01/02` are not public: ASIL-D classification, FTTI 10–20 ms and `B(D)+B(D)` independence claims are *(illustrative)* / *(assumption)* pending sign-off.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, calibration thresholds (slip lambda, yaw deadband, pedal divergence debounce, pump thermal derate at 105 C, HSA hysteresis) and power/current/memory figures are *(illustrative)* / *(assumption)*.
- Exact E2E profile assignment per ESC PDU (P04 vs P05), DoIP gateway routing details and `ECU-CH-EBCM` merge trace-boundary conditions require system-level integration agreement with the D2 domain owner.

