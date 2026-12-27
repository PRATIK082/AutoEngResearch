# ECU-CH-ASUS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-asus.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-asus.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-ASUS` is the zonal-hosted controller for air-spring ride height, body levelling and compressor / valve-block actuation. It reads four corner height sensors and body/axle accelerations, computes a plausibilised ride height and levelling demand bounded by the `ECU-CH-VDC` stability envelope, and drives air-spring inlet/exhaust solenoid valves plus the compressor and pressure accumulator. Production active chassis is organised around a **central Electronic Chassis Platform coordinator plus axle-local 48 V actuator controllers**; a published 48 V active suspension technical bulletin describes control signals issued every **5 ms**, **12 V Terminal 30** for controller networking and **48 V Terminal 40** for the power path, with brushless motors peaking around **2.0 kW** briefly ([D2 web evidence §1.4 `[R25]`](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). These 48 V / 12 V split and 5 ms command-cycle facts are used as the architectural envelope for active-chassis coordination; `ECU-CH-ASUS` itself commands pneumatic ride-height valves rather than the 1,200–1,400 Nm 48 V active roll actuators owned by `ECU-CH-ARS` / `ECU-CH-SCM`.

**Safety classification caveat (D2 gap `G6`):** ASIL-B for `ECU-CH-ASUS` is *(illustrative)* pending OEM HARA re-derivation; active chassis actuators delivering large roll or heave moments can create yaw or loss-of-control hazards, so this dossier does not treat ASIL-B as settled. Safe state = **hold current ride height, inhibit all air-spring valves and compressor, passive mechanical spring/damper behaviour retained**. Authority commands from `ECU-CH-VDC` are clipped to a speed- and stability-dependent envelope; loss of the ZCU heartbeat or VDC authority drives passive-safe hold.

**Working concept in one sentence:** sense corner heights and body dynamics -> plausibilise and bound levelling demand to the VDC envelope -> allocate valve/compressor actuation under dual-inverted enable on a separated 12 V logic / 48 V (or 12 V pneumatic) power path -> fail passive-safe by closing all valves and stopping the compressor with DTC/freeze frame.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-ASUS` — Adaptive Suspension ECU | Master catalogue §3 `USER-16` |
| Host | `ZCU-RL/RR` — regional zonal controller with an MPU-isolated ASIL-B *(illustrative)* safety partition hosting the suspension function | Master catalogue §3; D2 `G2`, `G4` |
| SoC class | S32K3-class 32-bit automotive MCU with lockstep option, MPU, HSM and CAN FD / LIN peripherals *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS, COM/CAN FD + LIN, E2E Profile 5 (height/status PDUs), Dem/Dcm/FiM/NvM/WdgM/Csm/SecOC, HSM secure boot | Protocol §2; [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | `SG-CH-05`: prevent unintended suspension actuation causing loss of directional stability *(OEM HARA pending)*; ASIL-B *(illustrative, re-derive per D2 `G6`)*; ISO 26262-9:2018 Table 1 allows `B(B)+QM(B)` or `A(B)+A(B)` only with independence + DFA; otherwise inherit highest ASIL | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26; `REQ-CH-FUN-006` |
| FTTI / cycle | 50 ms ride-height control cycle *(illustrative — D2 §6)*; 5 ms chassis-platform command ingestion *(sourced active-chassis bulletin `[R25]`)*; safe-state reaction <= 50 ms *(illustrative)* | `REQ-CH-PERF-003`, `[R25]` |
| Power envelope | 12 V Terminal 30 logic/networking feed separated from 48 V Terminal 40 active-chassis power where equipped *(sourced `[R25]`)*; pneumatic compressor on protected load feed with thermal duty cycle; one eFuse trip shall not remove both logic and passive-safe valve closure *(assumption)* | `REQ-CH-ENV-003`, D2 `G13`; `[R25]` |
| Thermal envelope | -40 to +125 C junction-grade *(assumption)*; -40 to +85 C ambient *(assumption)*; compressor thermal derate above calibrated cylinder-head temperature *(illustrative)* | `REQ-CH-ENV-004` |
| Compute / memory budget | 10–20 % CPU load at 50 ms task, 512 KB–1 MB Flash, 64–128 KB RAM, 16 KB NvM height calibration and freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): load-dependent levelling and aero-height mode with `ECU-CH-VDC` speed envelope; `VAR-PSUV-001` (premium SDV/ADS): active-chassis coordination with `ECU-CH-ARS`/`ECU-CH-SCM`/`ECU-CH-CDC` through central chassis platform and SOTIF ODD restriction; `VAR-CVAN-001` (commercial van): load-sensing rear levelling and trailer-grade compensation *(assumption)* | `REQ-CH-VAR-001..004`; D2 §6 |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-ASUS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-silent actuator loop | Not primary under current *(illustrative)* ASIL-B / 50 ms cycle; **conditional** pending HARA re-derivation (`G6`) | If HARA elevates to ASIL-D or FTTI < 20 ms, reparent to `SAFETY-ISLAND` with independent rail |
| `G2` | Regional I/O, high channel count, local power switching | **PASS — binding** | Host in `ZCU-RL/RR` with LIN local height sensors and solenoid/compressor drivers |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Delegated | Central chassis platform computes cross-axle coordination; `ECU-CH-VDC` owns stability envelope |
| `G4` | Safety redundancy / variant portability | Conditional | MPU-backed ASIL-B partition and FFI evidence against QM zonal tasks; separate 12 V / 48 V rails (`G13`) |
| `G5` | Certified legacy algorithm reuse | Conditional | Reuse signed levelling library only with variant coding and passive-safe valve default |

```mermaid
flowchart TD
  START["Candidate function adaptive suspension ride height"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Reparent to SAFETY ISLAND with independent rail"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU RL RR MPU isolated partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["Central chassis platform coordination"]
  ZCU --> G4{"G4 FFI and separate 12 V 48 V rails"}
  G4 -->|"YES"| FFI["MPU FFI evidence and separated power feeds"]
  G4 -->|"NO"| REJECT["Reject ZCU hosting until FFI proven"]
  FFI --> G5{"G5 certified levelling reuse"}
  REJECT --> G5
  G5 -->|"YES"| SIGNED["Signed variant coding and passive safe valve default"]
  G5 -->|"NO"| KEEP["Keep ECU CH ASUS functional ID"]
```

```mermaid
flowchart LR
  subgraph SENS["Ride height and vehicle dynamics"]
    H1["4 corner LIN height sensors"]
    BODY["Body accel and roll rate IMU"]
    LOAD["Vehicle load and door status"]
    VDC["ECU CH VDC stability envelope"]
    CPL["Central chassis platform coordinator"]
  end
  subgraph ZCU["ZCU RL RR MPU isolated ASIL B partition"]
    HEIGHT["SWC CH ASUS HEIGHT"]
    VALVE["SWC CH ASUS VALVE"]
    SUPPLY["SWC CH ASUS SUPPLY"]
    DIA["SWC CH ASUS DIA"]
    RTE["AUTOSAR CP RTE and E2E Transformer"]
  end
  subgraph ACT["Pneumatic actuators"]
    VB["Air spring inlet and exhaust valve block"]
    COMP["Compressor and pressure accumulator"]
    PRS["Air spring pressure sensors"]
  end
  H1 -->|"LIN local sensor frames"| HEIGHT
  BODY -->|"E2E P05"| DIA
  LOAD -->|"E2E P05"| DIA
  VDC -->|"Speed and stability envelope E2E P05"| DIA
  CPL <-->|"Cross axle coordination"| DIA
  DIA <--> RTE
  RTE <--> HEIGHT
  RTE <--> VALVE
  RTE <--> SUPPLY
  HEIGHT -->|"Height error and load estimate"| VALVE
  VALVE -->|"Raw valve and compressor request"| DIA
  SUPPLY -->|"Rail and thermal status"| DIA
  PRS --> HEIGHT
  PRS --> VALVE
  DIA -->|"Guarded enable and driver PWM"| VB
  DIA -->|"Guarded compressor enable"| COMP
```

```mermaid
flowchart LR
  subgraph PWR["Separated power domains"]
    T30["12 V Terminal 30 logic and CAN FD"]
    T40["48 V Terminal 40 active chassis power where equipped"]
    PNEU["Protected 12 V pneumatic compressor feed"]
    EF["Independent eFuses and load switch"]
  end
  subgraph ZONE["ZCU RL RR"]
    MPU["MPU isolated ASIL B partition"]
    MON["Supply thermal and watchdog monitor"]
    DRV["Valve and compressor drivers with current sense"]
  end
  T30 --> EF --> MPU
  T40 --> EF --> DRV
  PNEU --> EF --> DRV
  MPU -->|"Dual inverted enable"| MON
  MON -->|"Fail passive close valves"| DRV
  DRV -->|"Current and rail feedback"| MON
```

---
