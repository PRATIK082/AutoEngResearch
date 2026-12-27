# ECU-CH-ASUS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-asus.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-asus.md).

# ECU-CH-ASUS — Adaptive Suspension ECU: Deep Per-ECU V-Model Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D2 Chassis, Braking & Dynamics  
**Canonical ID:** `ECU-CH-ASUS` — Adaptive Suspension ECU (input `USER-16`) · **Domain SWC ancestors:** `SWC-CH-ASUS-HEIGHT`, `SWC-CH-ASUS-VALVE`, `SWC-CH-ASUS-DIA` · **Derived companion SWC:** `SWC-CH-ASUS-SUPPLY`  
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, rig and HIL sign-off *(assumption)*.  
**Baselines:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md) · [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) · [Diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md). Local-only tooling is referenced as plain-code `spec-kit` and `spec-kit-v-model` (no links).  
**Sourcing rule:** All numeric values not quoted from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*. Diagram labels are quoted ASCII; only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` are used.

---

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

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-ASUS-001` | Static load levelling after passenger/luggage load | Driver | IG_ON, `ARMED`, corner height deviation above deadband, speed below levelling limit | Height estimate -> bounded levelling demand -> inlet/exhaust valve actuation -> compressor support -> target height | ASIL-B *(illustrative)* | `UC-CH-009`, `REQ-CH-FUN-006`, `ECU-CH-ASUS` |
| `UC-ASUS-002` | Dynamic speed-dependent height and aero lowering | Driver + VDC | Vehicle speed above calibrated threshold, VDC envelope valid | Coordinated four-corner lowering within VDC stability and ground-clearance bounds | ASIL-B *(illustrative)* | `UC-CH-009`, `REQ-CH-FUN-006`, `ECU-CH-ASUS`, `ECU-CH-VDC` |
| `UC-ASUS-003` | Stability-envelope clipping during evasive manoeuvre | Driver + road | VDC yaw/lateral-accel envelope restricts chassis height or heave rate | Clip height demand and inhibit levelling until envelope recovers; no destabilising heave or roll moment | ASIL-B *(illustrative)* | `UC-CH-008`, `UC-CH-009`, `ECU-CH-ASUS`, `ECU-CH-VDC` |
| `UC-ASUS-004` | Passive-safe hold on ZCU heartbeat or sensor loss | Driver / workshop | VDC or chassis coordinator heartbeat loss, LIN height sensor implausible, compressor over-temperature | Close all air-spring valves, stop compressor, hold current ride height, latch DTC and telltale | ASIL-B *(illustrative)* | `UC-CH-009`, `REQ-CH-DIA-002`, `ECU-CH-ASUS` |
| `UC-ASUS-005` | Authenticated workshop levelling calibration | Workshop | DoIP UDS session, standstill, load removed, `0x27`/`0x29` authentication | `0x19` freeze frame, `0x2E` signed height offsets, `0x31` valve/compressor routine with standstill safing | ASIL-B / SEC | `UC-CH-012`, `REQ-CH-SEC-003`, `ECU-CH-ASUS` |

```mermaid
flowchart TD
  IN["Plausibilised corner heights load and VDC envelope"] --> ENV{"VDC stability envelope valid"}
  ENV -->|"NO"| HOLD["Hold current ride height and inhibit valves"]
  ENV -->|"YES"| ERR{"Height error above deadband"}
  ERR -->|"NO"| HOLD
  ERR -->|"YES"| SPD{"Speed within levelling window"}
  SPD -->|"NO"| HOLD
  SPD -->|"YES"| CLIP["Clip target height to speed load and clearance bounds"]
  CLIP --> SUP{"Compressor pressure and thermal OK"}
  SUP -->|"NO"| VENT_ONLY["Valve only levelling with compressor inhibited"]
  SUP -->|"YES"| ALLOC["Valve block and compressor allocation"]
  VENT_ONLY --> GATE{"MPU partition and dual inverted gate pass"}
  ALLOC --> GATE
  HOLD --> GATE
  GATE -->|"YES"| DRV["Guarded solenoid and compressor drive"]
  GATE -->|"NO"| SAFE["Fail passive safe close valves and stop compressor"]
```

---

## 3. Mandatory Requirement Types (8 Types, 29 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-FUN-001` | SYS.1 / SWE.1 | Estimate four-corner ride height from LIN height sensors and air-spring pressures, and perform static load levelling within calibrated deadband | `REQ-CH-FUN-006`, `REQ-CH-FUN-007` | ASIL-B *(illustrative)* / P1 | `REQ-CH-FUN-006`, `UC-CH-009` | `ATP-ASUS-001` load-levelling rig; `STP-ASUS-001` HIL | `UC-ASUS-001` |
| `REQ-ASUS-FUN-002` | SWE.1 / SWE.3 | Execute speed-dependent height and aero-lowering demands only within the `ECU-CH-VDC` stability and ground-clearance envelope | `REQ-CH-FUN-006`; `[R25]` active-chassis coordination | ASIL-B *(illustrative)* / P1 | `REQ-CH-FUN-006` | `ITP-ASUS-BRD-001` envelope clipping test | `UC-ASUS-002`, `UC-ASUS-003` |
| `REQ-ASUS-FUN-003` | SWE.3 | Drive air-spring inlet/exhaust valves and compressor with current feedback and thermal duty supervision; on any fault hold current ride height and inhibit valves | `REQ-CH-FUN-006`, D2 §6 passive-safe state | ASIL-B *(illustrative)* / P0 | `REQ-CH-FUN-006` | `ITP-ASUS-VALVE-001` valve bench; `STP-ASUS-002` | `UC-ASUS-004` |
| `REQ-ASUS-FUN-004` | SWE.1 | Coordinate cross-axle levelling with `ECU-CH-ARS` / `ECU-CH-SCM` / `ECU-CH-CDC` through the central chassis platform without creating a destabilising heave or roll moment | D2 `G1` production architecture `[R25]` | ASIL-B *(illustrative)* / P1 | `REQ-CH-FUN-006` | `STP-ASUS-003` multi-actuator HIL | `UC-ASUS-003` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-PERF-001` | SYS.2 / SWE.2 | Ingest chassis-platform coordination commands every **5 ms** *(sourced active-chassis bulletin `[R25]`)* and run ride-height control at 50 ms *(illustrative)* | `[R25]`; D2 §6 `ECU-CH-ASUS` 50 ms *(illustrative)* | ASIL-B *(illustrative)* / P1 | `REQ-CH-PERF-003` | `ITP-ASUS-002` bus-cycle and timing trace | `UC-ASUS-002` |
| `REQ-ASUS-PERF-002` | SYS.1 / SWE.1 | Enter passive-safe hold within 50 ms *(illustrative)* of VDC or chassis-coordinator heartbeat loss, LIN sensor implausibility or supply fault | Pending HARA-derived FTTI; D2 `G6` / `G11` | ASIL-B *(illustrative)* / P0 | `REQ-CH-FUN-006`, `REQ-CH-SAF-005` | `STP-ASUS-004` heartbeat and sensor fault injection | `UC-ASUS-004` |
| `REQ-ASUS-PERF-003` | SWE.3 | Bound compressor duty cycle and derate above calibrated cylinder-head temperature *(illustrative)* while preserving valve-based passive-safe closure | Thermal protection and D2 `G13` | ASIL-B *(illustrative)* / P2 | `REQ-CH-ENV-004` | `ATP-ASUS-002` thermal soak | `UC-ASUS-001`, `UC-ASUS-004` |
| `REQ-ASUS-PERF-004` | SYS.2 | Achieve worst-case response-time bound for the MPU-isolated suspension partition under full QM zonal bus and interrupt load *(illustrative target pending WCET proof)* | ISO 26262-9 Clause 6 FFI; D2 `G4` | ASIL-B *(illustrative)* / P1 | `REQ-CH-SAF-005` | `STP-ASUS-005` interference and bus-load test | `UC-ASUS-004` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-SAF-001` | SYS.1 | `SG-CH-05` prevent unintended chassis actuation causing loss of directional stability; safe state = hold current ride height, close valves, stop compressor, passive mechanical spring/damper retained | HARA pending (`G6`); `REQ-CH-FUN-006` | ASIL-B *(illustrative)* / P0 | `REQ-CH-FUN-006`, `HAZ-CH-001` | `ATP-ASUS-003`, `STP-ASUS-004` | `UC-ASUS-003`, `UC-ASUS-004` |
| `REQ-ASUS-SAF-002` | SYS.2 / SWE.2 | Prove freedom from interference from QM zonal tasks via MPU configuration, WCET, DMA and bus-access budgets; otherwise the suspension partition inherits the highest ASIL on the host | [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html); ISO 26262-6:2018 7.4.9; D2 `G4` | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-005` | `STP-ASUS-005` partitioning audit and fault injection | `UC-ASUS-004` |
| `REQ-ASUS-SAF-003` | SWE.1 / SWE.3 | Gate every valve and compressor drive on dual-inverted enable words, E2E verdict, height plausibility and current feedback; default outputs to valve-closed on reset | `REQ-CH-FUN-006`, `MOD-CH-001` | ASIL-B *(illustrative)* / P0 | `REQ-CH-FUN-006` | `UTP-ASUS-VALVE-001`, `ITP-ASUS-003` | `UC-ASUS-001`, `UC-ASUS-004` |
| `REQ-ASUS-SAF-004` | SYS.2 | Ensure one eFuse trip never removes both the ZCU logic feed and the passive-safe valve-closure path, including 12 V / 48 V DC/DC common-cause analysis | D2 `G13`; `[R25]` 12 V Terminal 30 / 48 V Terminal 40 split | ASIL-B *(illustrative)* / P1 | `REQ-CH-ENV-003` | `STP-ASUS-006` supply FMEA and fault injection | `UC-ASUS-004` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images and rollback protection on the ZCU hosting the suspension partition | UN R155 / ISO/SAE 21434 | ASIL-B / SEC-P0 | `REQ-CH-SEC-001` | `STP-ASUS-007` signed/unsigned image test | `UC-ASUS-005` |
| `REQ-ASUS-SEC-002` | SYS.2 / SWE.2 | Protect VDC envelope and chassis-coordinator PDUs with AUTOSAR E2E P05 and SecOC MAC + freshness at the gateway boundary; reject forged height commands | `REQ-CH-SEC-002`; spoofing TARA | ASIL-B / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-ASUS-005` replay and MAC mismatch | `UC-ASUS-003`, `UC-ASUS-005` |
| `REQ-ASUS-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` height-offset writes and `0x31` valve/compressor routines unless UDS `0x27`/`0x29` authentication passes at standstill with engine off *(assumption)* | `REQ-CH-SEC-004`; workshop safing | ASIL-B / SEC-P1 | `REQ-CH-SEC-004` | `ITP-ASUS-006` negative-response test | `UC-ASUS-005` |
| `REQ-ASUS-SEC-004` | SYS.2 | Block OTA activation while levelling is active and log integrity violations to `ECU-SY-EDR` / IDS | `REQ-CH-SEC-003`; UN R156 safe-state gate | ASIL-B / SEC-P1 | `REQ-CH-SEC-003` | `ATP-ASUS-004` OTA inhibition test | `UC-ASUS-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001` | ASIL-B / P1 | `REQ-CH-DIA-001` | `ITP-ASUS-006` UDS conformance | `UC-ASUS-005` |
| `REQ-ASUS-DIA-002` | SWE.1 | Latch DTC plus freeze frame and drive suspension telltale for air-spring valve open/short, height-sensor implausibility, compressor stall/over-temperature, E2E/SecOC loss and lost VDC communication | `REQ-CH-DIA-002` (D2 baseline family `C1C00`) | ASIL-B *(illustrative)* / P1 | `REQ-CH-DIA-002` | `STP-ASUS-004` fault-injection matrix | `UC-ASUS-004` |
| `REQ-ASUS-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for valve self-test, compressor prime and height-offset learn only under authenticated standstill safing *(DTC hex codes illustrative)* | `REQ-CH-DIA-003` | ASIL-B / P1 | `REQ-CH-DIA-003` | `ITP-ASUS-007` routine abort test | `UC-ASUS-005` |
| `REQ-ASUS-DIA-004` | SYS.2 | Report RXSWIN, part number and signed calibration-signature DIDs for `ECU-SY-VHM` / `ECU-SY-UCM` campaign gating | `REQ-CH-DIA-005`, UN R156 | ASIL-B / P2 | `REQ-CH-DIA-005` | `ATP-ASUS-004` RXSWIN check | `UC-ASUS-005` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, enable load-dependent levelling and aero-height mode bounded by `ECU-CH-VDC` speed limit | `REQ-CH-VAR-001` | ASIL-B *(illustrative)* / P1 | `REQ-CH-VAR-001` | `ATP-ASUS-005` BEV load and aero test | `UC-ASUS-001`, `UC-ASUS-002` |
| `REQ-ASUS-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable central chassis platform coordination with `ECU-CH-ARS`/`SCM`/`CDC` and SOTIF ODD restriction of active height changes | `REQ-CH-VAR-002`, ISO 21448:2022 | ASIL-B *(illustrative)* / P1 | `REQ-CH-VAR-002` | `STP-ASUS-008` ODD and interference injection | `UC-ASUS-003` |
| `REQ-ASUS-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure rear load-sensing levelling and trailer-grade compensation via signed variant coding *(assumption)* | `REQ-CH-VAR-003` | ASIL-B *(illustrative)* / P1 | `REQ-CH-VAR-003` | `ATP-ASUS-006` loaded van rig test | `UC-ASUS-001` |
| `REQ-ASUS-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so ZCU-RL/RR hosting changes never drop safety goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004` | ASIL-B / P1 | `REQ-CH-VAR-004` | `ITP-ASUS-008` variant-matrix audit | `UC-ASUS-005` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-IF-001` | SYS.2 / SWE.2 | Protect VDC envelope and chassis-coordinator PDUs with AUTOSAR E2E Profile 5 (CRC-16 0x1021, 8-bit counter, implicit 16-bit Data ID) or Profile 4 where ASIL-D uplink is required, little-endian encoding | [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; `REQ-CH-IF-001` | ASIL-B / P1 | `REQ-CH-IF-001` | `ITP-ASUS-005` CRC/counter/timeout injection | `UC-ASUS-002`, `UC-ASUS-004` |
| `REQ-ASUS-IF-002` | SWE.1 | Acquire four corner height sensors over LIN with explicit mm scaling, timeout supervision and stale-frame rejection | `REQ-CH-IF-005`; D2 §6 `CH_ASUS_Height_1..4` | ASIL-B *(illustrative)* / P1 | `REQ-CH-IF-005` | `ITP-ASUS-001` LIN fault injection | `UC-ASUS-001`, `UC-ASUS-004` |
| `REQ-ASUS-IF-003` | SWE.2 | Publish `CH_ASUS_Height_1..4` (mm), `CH_ASUS_ValveCmd` (duty %), `CH_ASUS_Compressor` (bool), `CH_ASUS_Active` (bool) and `CH_ASUS_SafeState` (enum) with explicit units and timeout supervision | D2 §6 `ECU-CH-ASUS` signal list | ASIL-B *(illustrative)* / P1 | `REQ-CH-IF-005` | `ITP-ASUS-002` signal matrix check | `UC-ASUS-001` |
| `REQ-ASUS-IF-004` | SWE.1 | Accept `CH_VDC_Envelope` and central chassis-platform coordination commands only with valid E2E + SecOC and 5 ms / 50 ms heartbeat bounds *(sourced 5 ms platform cycle `[R25]`)* | `REQ-CH-IF-004`, `[R25]` | ASIL-B / P0 | `REQ-CH-IF-004` | `STP-ASUS-004` heartbeat loss | `UC-ASUS-003`, `UC-ASUS-004` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot cause unintended air-spring valve or compressor actuation | `REQ-CH-ENV-001`; UN R10 | ASIL-B / P0 | `REQ-CH-ENV-001` | `STP-ASUS-009` EMC chamber with live valves | `UC-ASUS-004` |
| `REQ-ASUS-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without corrupting height calibration or leaving valves open | `REQ-CH-ENV-002` | ASIL-B / P1 | `REQ-CH-ENV-002` | `STP-ASUS-010` supply transient bench | `UC-ASUS-004` |
| `REQ-ASUS-ENV-003` | SYS.2 / HWE | Separate 12 V Terminal 30 logic from 48 V Terminal 40 active-chassis power where equipped, and protect the compressor feed with an independent eFuse; one eFuse trip shall not defeat passive-safe valve closure | `REQ-CH-ENV-003`, D2 `G13`; `[R25]` | ASIL-B *(illustrative)* / P1 | `REQ-CH-ENV-003` | `STP-ASUS-006` supply FMEA | `UC-ASUS-004` |
| `REQ-ASUS-ENV-004` | HWE / SWE.1 | Thermally derate compressor duty above calibrated head temperature *(illustrative)* while prioritising braking and steering loads over suspension comfort | `REQ-CH-ENV-004` | ASIL-B / P2 | `REQ-CH-ENV-004` | `ATP-ASUS-002` thermal soak | `UC-ASUS-001` |

---

## 4. V-Model Chain with Paired ATP / STP / ITP / UTP

Pairing rule: every `REQ-ASUS-*` has an `ATP-ASUS-*` acceptance criterion at SYS.1; every `SYS-ASUS-*` / `HAZ-ASUS-*` has an `STP-ASUS-*` system or fault-injection test; every `ARCH-ASUS-*` has an `ITP-ASUS-*` target-bus integration test; every `MOD-ASUS-*` has a `UTP-ASUS-*` unit test. All gates are *target* `**Status**: Approved` pending OEM HARA, rig and HIL sign-off *(assumption)*. No `Implements` directive may skip from `DOM`/`SYS.1` directly to `MOD` without `SYS.2`/`SWE.1`/`SWE.2`.

| Level | ASPICE 4.1 / ISO 26262 work product | Development artifact ID | Paired test plan ID | Objective and pass gate | Status |
|---|---|---|---|---|---|
| `DOM` | SYS.1 extraction context; stakeholder requirements | `DOM-ASUS-001` | `ATP-ASUS-DOM-001` | Active-chassis coordination envelope, 12 V/48 V power split, UN R10 and HARA re-derivation trigger | **Status**: Approved *(target)* |
| `SYS.1` | SYS.1 Extract System Requirements; HARA | `REQ-ASUS-SYS1-001` | `ATP-ASUS-SYS1-001` | `SG-CH-05`, ASIL re-derivation (`G6`), passive-safe state and height envelope | **Status**: Approved *(target)* |
| `HAZ` | ISO 26262-3 HARA and Safety Goals | `HAZ-ASUS-001` | `STP-ASUS-HAZ-001` | Unintended heave/roll stability hazard and ASIL classification *(assumption)* | **Status**: Approved *(target)* |
| `SYS.2` | SYS.2 Analyze / SYS.3 Allocate; TSR, FFI, safe state | `SYS-ASUS-002` | `STP-ASUS-SYS2-001` | ZCU MPU partition, VDC clipping, supply separation and FFI evidence | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3 hardware safety mechanisms | `HWE-ASUS-001` | `STP-ASUS-HWE-001` | LIN/CAN FD, valve current sense, 12 V / 48 V eFuses, UN R10 / LV 124 | **Status**: Approved *(target)* |
| `SWE.1` | SWE.1 Specify Software Requirements; SSR | `REQ-ASUS-SWE1-001` | `ITP-ASUS-SWE1-001` | SSR height plausibility, envelope clipping, E2E verdict gating, Dem behaviour | **Status**: Approved *(target)* |
| `SWE.2` | SWE.2 Design Software Architecture; SWC/RTE/VFB | `ARCH-ASUS-002` | `ITP-ASUS-SWE2-001` | Four-SWC partitioning, scheduling, port interfaces, AUTOSAR CP layers | **Status**: Approved *(target)* |
| `SWE.3` | SWE.3 Detail Software Design (repository convention) | `MOD-ASUS-003` | `UTP-ASUS-SWE3-001` | Runnables, height state machine, debounce, dual-inverted valve enable | **Status**: Approved *(target)* |
| `SWE.4` | SWE.3 construction + SWE.4 Verify Software Units | `MOD-ASUS-CODE-004` | `UTP-ASUS-SWE4-001` | MISRA C:2025 / CERT C, static allocation, guarded valve drive | **Status**: Approved *(target)* |

### 4.1 Status Gates and `Implements`-Directive Trace

- `DOM-ASUS-001`: **Status**: Approved *(target)*; paired `ATP-ASUS-DOM-001`; **Implements**: `REQ-CH-FUN-006`, `REQ-CH-ENV-003`.
- `REQ-ASUS-SYS1-001`: **Status**: Approved *(target)*; paired `ATP-ASUS-SYS1-001`; **Implements**: `DOM-ASUS-001`.
- `HAZ-ASUS-001`: **Status**: Approved *(target)*; paired `STP-ASUS-HAZ-001`; **Implements**: `REQ-ASUS-SYS1-001`.
- `SYS-ASUS-002`: **Status**: Approved *(target)*; paired `STP-ASUS-SYS2-001`; **Implements**: `HAZ-ASUS-001`, `REQ-ASUS-SYS1-001`.
- `HWE-ASUS-001`: **Status**: Approved *(target)*; paired `STP-ASUS-HWE-001`; **Implements**: `SYS-ASUS-002`.
- `REQ-ASUS-SWE1-001`: **Status**: Approved *(target)*; paired `ITP-ASUS-SWE1-001`; **Implements**: `SYS-ASUS-002`, `HWE-ASUS-001`.
- `ARCH-ASUS-002`: **Status**: Approved *(target)*; paired `ITP-ASUS-SWE2-001`; **Implements**: `REQ-ASUS-SWE1-001`.
- `MOD-ASUS-003`: **Status**: Approved *(target)*; paired `UTP-ASUS-SWE3-001`, `UTP-ASUS-VALVE-001`, `UTP-ASUS-DIA-001`; **Implements**: `ARCH-ASUS-002`.
- `MOD-ASUS-CODE-004`: **Status**: Approved *(target)*; paired `UTP-ASUS-SWE4-001`; **Implements**: `MOD-ASUS-003`.

### 4.2 Paired Test Plan Matrix and `Implements`-Directive Guard

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-ASUS-001`..`ATP-ASUS-006` | `DOM-ASUS-001`, `REQ-ASUS-SYS1-001` | `REQ-ASUS-FUN-*`, `REQ-ASUS-PERF-*`, `REQ-ASUS-SAF-001` | `**Status**: Approved` on `SYS.1` | Load levelling, aero height, thermal duty, variant rig tests pass |
| System | `STP-ASUS-001`..`STP-ASUS-010` | `HAZ-ASUS-001`, `SYS-ASUS-002`, `HWE-ASUS-001` | `HAZ-ASUS-001`, `SYS-ASUS-002`, `HWE-ASUS-001` | `**Status**: Approved` on `HWE` | HIL envelope/fault injection, FFI, supply FMEA, EMC and LV 124 pass |
| Integration | `ITP-ASUS-001`..`ITP-ASUS-008` | `REQ-ASUS-SWE1-001`, `ARCH-ASUS-002` | `REQ-ASUS-SWE1-001`, `ARCH-ASUS-002` | `**Status**: Approved` on `SWE.2` | LIN sensors, E2E P05 + SecOC, UDS/DoIP, 5 ms / 50 ms bus cycles pass |
| Unit | `UTP-ASUS-001`..`UTP-ASUS-004` | `MOD-ASUS-003`, `MOD-ASUS-CODE-004` | `MOD-ASUS-003`, `MOD-ASUS-CODE-004` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on safety guards |

```mermaid
flowchart LR
  DOM["DOM ASUS 001"] -->|"Implements"| S1["SYS 1 REQ ASUS SYS1 001"]
  S1 -->|"Implements"| HAZ["HAZ HAZ ASUS 001"]
  HAZ -->|"Implements"| S2["SYS 2 SYS ASUS 002"]
  S2 -->|"Implements"| HW["HWE HWE ASUS 001"]
  HW -->|"Implements"| SW1["SWE 1 REQ ASUS SWE1 001"]
  SW1 -->|"Implements"| SW2["SWE 2 ARCH ASUS 002"]
  SW2 -->|"Implements"| SW3["SWE 3 MOD ASUS 003"]
  SW3 -->|"Implements"| SW4["SWE 4 MOD ASUS CODE 004"]
  ATP["ATP ASUS 001"] -.->|"Verifies"| S1
  STP["STP ASUS 004"] -.->|"Verifies"| S2
  ITP["ITP ASUS 005"] -.->|"Verifies"| SW2
  UTP["UTP ASUS 001"] -.->|"Verifies"| SW4
```

### 4.3 Functional / Safety / Interface Chains

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-ASUS-001` | Vehicle shall provide load levelling and speed-dependent height within the VDC stability envelope | `REQ-CH-FUN-006`, `REQ-ASUS-FUN-001` | `ATP-ASUS-001`, `ATP-ASUS-003` |
| `SYS.2` | `SYS2-ASUS-001` | Allocate height estimation to `HEIGHT`, valve allocation to `VALVE`, power/thermal supervision to `SUPPLY` and guarded gate to `DIA` | `REQ-CH-FUN-006` | `STP-ASUS-SYS2-001` |
| `SWE.1` | `SWE1-ASUS-001` | SSR: corner height plausibility, VDC envelope clipping, pressure/thermal derate, LIN timeout | `REQ-ASUS-FUN-002`, `REQ-ASUS-IF-002` | `ITP-ASUS-SWE1-001` |
| `SWE.3` | `SWE3-ASUS-001` | Implement levelling state machine, valve deadband hysteresis and dual-inverted valve enable | `MOD-CH-001` | `UTP-ASUS-VALVE-001` |
| `SWE.4` | `SWE4-ASUS-001` | Saturated fixed-point arithmetic, static arrays, bounded LIN parser, guarded valve PWM write | `REQ-ASUS-SAF-003` | `UTP-ASUS-SWE4-001` |

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `SYS1-ASUS-SAF-001` | `SG-CH-05` prevent unintended chassis actuation causing instability | ASIL-B *(illustrative)* / 50 ms *(illustrative)* | `REQ-CH-FUN-006`, `HAZ-CH-001` | `ATP-ASUS-SYS1-001`, `STP-ASUS-HAZ-001` |
| `SYS.2` | `SYS2-ASUS-SAF-001` | TSR: MPU partition FFI, VDC envelope clip, passive-safe valve closure and separated 12 V / 48 V rails | ASIL-B *(illustrative)* / 50 ms *(illustrative)* | `REQ-ASUS-SAF-001`, `REQ-ASUS-SAF-002` | `STP-ASUS-004`, `STP-ASUS-005`, `STP-ASUS-006` |
| `SWE.1` | `SWE1-ASUS-SAF-001` | SSR: E2E P05 + SecOC, LIN plausibility, compressor thermal guard, default valve-closed | ASIL-B *(illustrative)* / 50 ms *(illustrative)* | `REQ-ASUS-SAF-003`, `REQ-ASUS-IF-004` | `ITP-ASUS-003` |
| `SWE.3` | `SWE3-ASUS-SAF-001` | Dual-inverted `enable`/`enable_inv`, independent monitor runnable, Dem and telltale drive | ASIL-B *(illustrative)* / 50 ms *(illustrative)* | `MOD-CH-001` | `UTP-ASUS-DIA-001` |
| `SWE.4` | `SWE4-ASUS-SAF-001` | Guarded valve drive only when `(enable == 0xA55A) && (enable_inv == 0x5AA5) && E2E_OK && SUPPLY_OK` | ASIL-B *(illustrative)* | `REQ-ASUS-SAF-003` | `UTP-ASUS-SWE4-001` |

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture on `ZCU-RL/RR`: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (LIN height sensor driver, valve/compressor driver, rail/thermal driver) -> MCAL. Four SWCs derive from the D2 ancestor list plus a derived `SWC-CH-ASUS-SUPPLY` for the 12 V / 48 V and thermal safety argument (D2 `G13`).

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP MPU isolated ASIL B partition illustrative"]
    HEIGHT["SWC CH ASUS HEIGHT corner height and load estimator"]
    VALVE["SWC CH ASUS VALVE levelling and valve allocator"]
    SUPPLY["SWC CH ASUS SUPPLY rail thermal and compressor guard"]
    DIA["SWC CH ASUS DIA safety gate E2E diagnostics coding"]
  end
  subgraph RTE["RTE and VFB"]
    E2E["E2E Transformer P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM signed height calibration"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    LIND["LIN height sensor driver"]
    VALVED["Valve block and compressor driver with current sense"]
    SUPD["12 V and 48 V rail and temperature ADC"]
    CANFD["CAN FD driver"]
  end
  HEIGHT <--> VFB
  VALVE <--> VFB
  SUPPLY <--> VFB
  DIA <--> VFB
  VFB <--> E2E
  E2E <--> SECOC
  HEIGHT -->|"height error and load"| VALVE
  VALVE -->|"raw valve and compressor request"| DIA
  SUPPLY -->|"rail and thermal status"| DIA
  LIND --> HEIGHT
  SUPD --> SUPPLY
  CANFD <--> SECOC
  DIA -->|"guarded PWM and enable"| VALVED
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> DIA
  WDG --> DIA
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-ASUS-HEIGHT` | Corner height plausibility, load estimate, VDC envelope height bounds | `SWC-CH-ASUS-HEIGHT` | ASIL-B *(illustrative)* | `Task_Height` 50 ms (LIN poll 20 ms) | 0.9 ms |
| `SWC-CH-ASUS-VALVE` | Levelling demand, valve phase allocation and compressor request | `SWC-CH-ASUS-VALVE` | ASIL-B *(illustrative)* | `Task_Valve` 50 ms | 1.1 ms |
| `SWC-CH-ASUS-SUPPLY` | 12 V / 48 V rail supervision, compressor thermal derate and eFuse fault detection | Derived from D2 `G13` | ASIL-B *(illustrative)* | `Task_Supply` 50 ms | 0.5 ms |
| `SWC-CH-ASUS-DIA` | Independent safety gate with dual-inverted enable, E2E/SecOC, UDS/DoIP, Dem and signed variants | `SWC-CH-ASUS-DIA` | ASIL-B / SEC | `Task_Mon` 50 ms + event UDS | 0.7 ms |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-CH-ASUS-HEIGHT` — Corner Height and Load Estimation

**Purpose:** decode four LIN height-sensor frames, cross-check against air-spring pressures and body acceleration, estimate vehicle load and derive a plausibilised target height clipped to the `ECU-CH-VDC` stability envelope.

```mermaid
flowchart LR
  LIN["4 LIN corner height sensors"] --> DEB["Stale frame and range debounce"]
  PRS["Air spring pressure sensors"] --> PLAUS["Pressure vs height plausibility"]
  BODY["Body accel and roll rate"] --> PLAUS
  DEB --> PLAUS
  PLAUS --> LOAD["Load and corner height estimate"]
  VDC["VDC speed and stability envelope"] --> CLIP["Target height clip"]
  LOAD --> CLIP
  CLIP --> OUT["Port CH_ASUS_Height_1..4 and CH_ASUS_HeightState"]
```

```mermaid
flowchart TD
  START["50 ms height runnable"] --> LINOK{"All LIN height frames fresh and in range"}
  LINOK -->|"NO"| DB{"Fault persistent over debounce"}
  DB -->|"NO"| START
  DB -->|"YES"| DEG["Mark corner degraded and request hold"]
  LINOK -->|"YES"| PLAUS{"Pressure and body accel plausible"}
  PLAUS -->|"NO"| DEG
  PLAUS -->|"YES"| ENV{"VDC stability envelope active"}
  ENV -->|"YES"| CLIP["Restrict height change rate and target"]
  ENV -->|"NO"| NORM["Normal height target from mode and load"]
  CLIP --> PUB["Publish height error and target"]
  NORM --> PUB
  DEG --> OUT["Publish hold state to VALVE and DIA"]
  PUB --> OUT
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | LIN corner height frames, air-spring pressures, body accel | mm, bar, m/s² | LIN timeout/range check; E2E P05 for CAN body accel | 20–50 ms *(illustrative)* |
| In | `CH_VDC_Envelope`, `CH_CPL_HeightReq` | enum / mm | E2E P05 + SecOC via `DIA` | 5 ms *(sourced `[R25]`)* / 50 ms *(illustrative)* |
| Out | `CH_ASUS_Height_1..4`, `CH_ASUS_HeightErr`, `CH_ASUS_HeightState` | mm, mm, bitfield | Internal ASIL-B VFB | 50 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Height` 50 ms *(illustrative)*, WCET 0.9 ms *(illustrative)*; calibration: height zero offsets, LIN timeout, pressure-to-height map, envelope height bounds, load thresholds *(illustrative)*.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| LIN height sensor open or stale | Frame timeout or range violation | Exclude corner, hold current height, inhibit valves | `C1C00` *(illustrative family)*, `0x19` freeze frame |
| Pressure vs height implausibility | Cross-sensor divergence > threshold *(illustrative)* | Inhibit levelling, passive-safe hold | `C1C01` *(illustrative)* |

### 6.2 `SWC-CH-ASUS-VALVE` — Levelling and Valve Allocation

**Purpose:** convert height error into bounded valve open times and compressor demand, enforce speed and clearance limits, and issue raw requests to the dual-inverted safety gate.

```mermaid
flowchart LR
  ERR["Corner height error and load"] --> DEAD{"Error above deadband"}
  DEAD -->|"NO"| IDLE["All valves closed compressor off"]
  DEAD -->|"YES"| CLIP["Bound by speed clearance and VDC envelope"]
  CLIP --> ALLOC["Inlet or exhaust valve phase allocator"]
  ALLOC --> SUP{"Compressor available"}
  SUP -->|"YES"| COMP["Compressor enable request"]
  SUP -->|"NO"| VENT["Valve only levelling"]
  COMP --> RAW["Raw valve and compressor request to DIA"]
  VENT --> RAW
  IDLE --> RAW
```

```mermaid
flowchart TD
  EN["50 ms valve runnable"] --> ARM{"Height state valid and VDC envelope OK"}
  ARM -->|"NO"| CLOSE["Close all valves and stop compressor"]
  ARM -->|"YES"| ERR{"Height error above deadband"}
  ERR -->|"NO"| CLOSE
  ERR -->|"YES"| SPD{"Speed within levelling window"}
  SPD -->|"NO"| CLOSE
  SPD -->|"YES"| PHASE{"Corner below or above target"}
  PHASE -->|"Below target"| INLET["Open inlet valves and request compressor if pressure low"]
  PHASE -->|"Above target"| EXHAUST["Open exhaust valves with compressor off"]
  INLET --> GATE["Request guarded enable from DIA"]
  EXHAUST --> GATE
  CLOSE --> GATE
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_ASUS_HeightErr`, `CH_ASUS_HeightState`, `CH_ASUS_CompressorPressure`, `CH_ASUS_ThermalState` | mm, bitfield, bar, enum | Internal VFB from `HEIGHT` / `SUPPLY` | 50 ms *(illustrative)* |
| Out | `CH_ASUS_RawValveReq_1..4`, `CH_ASUS_RawCompReq` | ms open time, bool | Internal VFB -> `DIA` | 50 ms *(illustrative)* |
| Out | `CH_ASUS_ValveCmd`, `CH_ASUS_Compressor`, `CH_ASUS_Active` | duty %, bool, bool | E2E P05 via `DIA` | 50 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Valve` 50 ms *(illustrative)*, WCET 1.1 ms *(illustrative)*; calibration: height deadband, valve open-time map, pressure reserve target, speed/clearance inhibit thresholds *(illustrative)*.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Air-spring valve stuck open or short | Valve current feedback vs commanded duty | Close affected circuit, hold height, passive-safe state | `C1C02` *(illustrative)*, `0x31` valve self-test |
| Compressor stall or over-temperature | Current draw and head temperature | Compressor off, valve-only levelling or hold | `C1C03` *(illustrative)*, `ATP-ASUS-002` |

### 6.3 `SWC-CH-ASUS-SUPPLY` — Rail, Thermal and Compressor Guard

**Purpose:** supervise the 12 V Terminal 30 logic feed, 48 V Terminal 40 active-chassis feed where equipped, and protected compressor feed; compute thermal derate and report common-cause eFuse status to the safety gate (D2 `G13`).

```mermaid
flowchart LR
  R12["12 V Terminal 30 logic"] --> MON["Rail and eFuse monitor"]
  R48["48 V Terminal 40 active chassis where equipped"] --> MON
  PNEU["Compressor feed and current"] --> MON
  TEMP["Compressor head and driver temperature"] --> DER["Thermal derate calculator"]
  MON --> OUT1["Port CH_ASUS_SupplyState"]
  DER --> OUT2["Port CH_ASUS_ThermalState"]
```

```mermaid
flowchart TD
  TOP["50 ms supply monitor"] --> RAIL{"All required rails within window"}
  RAIL -->|"NO"| SAFE["Request passive safe hold and log supply DTC"]
  RAIL -->|"YES"| TH{"Compressor head above derate threshold"}
  TH -->|"YES"| LIMIT["Inhibit compressor and notify VALVE"]
  TH -->|"NO"| OK["Publish nominal supply and thermal state"]
  SAFE --> OUT["Publish supply state to DIA"]
  LIMIT --> OUT
  OK --> OUT
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | 12 V / 48 V rail ADC, eFuse status, compressor current, temperature | V, A, C, bool | Hardware monitor + ADC plausibility | 50 ms *(illustrative)* |
| Out | `CH_ASUS_SupplyState`, `CH_ASUS_ThermalState`, `CH_ASUS_CompReady` | bitfields, bool | Internal VFB -> `VALVE` / `DIA` | 50 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Supply` 50 ms *(illustrative)*, WCET 0.5 ms *(illustrative)*; calibration: rail under/over-voltage windows, compressor overcurrent threshold, thermal derate curve *(illustrative)*. The 12 V Terminal 30 / 48 V Terminal 40 split is sourced `[R25]`.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| eFuse trip or rail undervoltage | Rail ADC and eFuse diagnostic | Passive-safe valve closure, compressor off | `C1C04` *(illustrative)* |
| Compressor over-temperature | Temperature ADC | Derate then inhibit compressor | `C1C03` *(illustrative)* |

### 6.4 `SWC-CH-ASUS-DIA` — Safety Gate, E2E, Diagnostics and Calibration

**Purpose:** monitor MPU partition health, verify E2E P05 + SecOC and VDC heartbeat, enforce dual-inverted valve/compressor enable, drive the passive-safe valve default, and terminate UDS/DoIP, Dem/FiM and signed calibration.

```mermaid
flowchart LR
  HEIGHT["HEIGHT state"] --> CHK["Independent plausibility and envelope checks"]
  VALVE["VALVE raw request"] --> CHK
  SUPPLY["SUPPLY rail and thermal state"] --> CHK
  E2E["E2E P05 and SecOC status"] --> CHK
  WDG["WdgM and MPU partition status"] --> CHK
  CHK --> DEC{"All safety gates pass"}
  DEC -->|"YES"| DUAL["Dual inverted enable words"]
  DEC -->|"NO"| SAFE["Close all valves and stop compressor"]
  DUAL --> DRV["Guarded valve and compressor PWM"]
  SAFE --> WARN["Telltale and Dem freeze frame"]
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester
  participant GW as DoIP gateway
  participant DIA as SWC CH ASUS DIA
  participant MON as Independent monitor
  participant NVM as NvM and HSM
  TST->>GW: UDS 0x22 read RXSWIN and height coding
  GW->>DIA: Routed UDS request
  DIA->>NVM: Read signed RXSWIN DID
  DIA-->>TST: Positive response
  TST->>DIA: UDS 0x2E write height offset dataset
  DIA->>MON: Query levelling active and standstill
  MON-->>DIA: Inactive standstill and no VDC envelope conflict
  DIA->>NVM: Verify HSM signature and variant binding
  alt Signature valid and safing satisfied
    DIA->>NVM: Commit signed height offset slot
    DIA-->>TST: 0x2E positive response
  else Signature invalid or levelling active
    DIA-->>TST: NRC 0x33 or 0x22
    DIA->>MON: Log integrity event
  end
  TST->>DIA: UDS 0x31 valve self test
  DIA->>MON: Guarded standstill valve test
  MON-->>DIA: Current feedback pass or abort
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD PDUs from `VDC`, central chassis platform, `IMU`, `LOAD` | AUTOSAR PDU, little-endian | E2E P05 + SecOC MAC/freshness | 5–50 ms *(illustrative / `[R25]`)* |
| In | UDS `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` | ISO 14229-1 | `0x27`/`0x29` auth + safing interlock | Event |
| Out | `CH_ASUS_Enable`, `CH_ASUS_EnableInv`, `CH_ASUS_SafeState` | 0xA55A / 0x5AA5, enum | Dual-inverted storage + hardware monitor | 50 ms *(illustrative)* |
| Out | `CH_ASUS_ValveCmd`, `CH_ASUS_Compressor`, `CH_RXSWIN`, `CH_Dem_EventReq` | duty %, bool, string, event | E2E P05 + Dem / gateway | 50 ms / event |

**Scheduling & calibration:** `Task_Mon` 50 ms *(illustrative)*, WCET 0.7 ms *(illustrative)*; VDC envelope heartbeat 5 ms *(sourced `[R25]` for platform command cycle)*; OTA activation blocked while levelling active (`REQ-ASUS-SEC-004`).

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| VDC or coordinator heartbeat loss | E2E MaxDeltaCounter and timeout | Passive-safe hold, close valves, compressor off | `U0121`, `U0293` *(illustrative)* |
| MPU partition / WdgM fault | MPU violation and WdgM | Reset partition, valve-closed hardware default | `B1342` *(illustrative)* |
| Unsigned height calibration | HSM signature at boot | Inhibit levelling, passive-safe hold | `U0300`, NRC `0x33` / `0x22` |

---

## 7. Operating Modes and End-to-End Fault Injection

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> HOLD: Self test height plausibility and E2E healthy
  INIT --> SAFE_PASSIVE: Fatal self test or MPU fault
  HOLD --> LEVELLING: Height error above deadband and envelope valid
  LEVELLING --> AERO_HEIGHT: Speed dependent height mode active
  AERO_HEIGHT --> LEVELLING: Speed below threshold
  LEVELLING --> HOLD: Target height reached
  AERO_HEIGHT --> HOLD: Target height reached
  LEVELLING --> ENVELOPE_CLIP: VDC stability envelope restricts actuation
  ENVELOPE_CLIP --> HOLD: Clipped demand resolved
  HOLD --> DEGRADED: LIN sensor or compressor fault
  LEVELLING --> DEGRADED: Valve current or supply fault
  DEGRADED --> HOLD: Fault debounced and passive safe hold entered
  DEGRADED --> SAFE_PASSIVE: Second independent fault or heartbeat loss
  SAFE_PASSIVE --> SERVICE: Fault latched and workshop repair
  SERVICE --> INIT: Authenticated repair and ignition cycle
```

```mermaid
sequenceDiagram
  autonumber
  participant VDC as ECU CH VDC
  participant HEIGHT as SWC CH ASUS HEIGHT
  participant VALVE as SWC CH ASUS VALVE
  participant SUPPLY as SWC CH ASUS SUPPLY
  participant DIA as SWC CH ASUS DIA
  participant VB as Valve block and compressor
  VDC->>DIA: 5 ms E2E P05 stability and speed envelope
  DIA->>HEIGHT: Validated envelope and height command
  HEIGHT->>VALVE: Corner height error and load estimate
  SUPPLY->>VALVE: Rail and compressor thermal state nominal
  VALVE->>DIA: Raw inlet valve and compressor request
  DIA->>VB: Dual inverted enable plus guarded PWM
  Note over VDC,VB: Inject VDC heartbeat loss and compressor over temperature
  DIA-->>HEIGHT: E2E timeout on VDC envelope PDU
  SUPPLY-->>VALVE: Compressor thermal derate active
  VALVE->>DIA: Raw request withdrawn
  DIA->>VB: Clear enable words close all valves stop compressor
  DIA-->>VDC: Passive safe hold and Dem freeze frame
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`ASUS_ValveGate`):** ports `RawValveReq[4]`, `RawCompReq`, `HeightState`, `SupplyState`, `E2EStatus`, `EnvelopeStatus`; runnable `RE_AsusValveGate_50ms`; internal data `uint16 enable_word`, `uint16 enable_inv_word`, `uint16 dem_bitmask`; return codes `ASUS_OK (0)`, `ASUS_NOT_OK (1)`, `ASUS_HOLD (2)`; error handling = clear both enable words, close valves, stop compressor, report Dem event.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, bounded valve loop and dual-inverted passive-safe storage:

```c
#include "E2E.h"
#include "Dem.h"
#include "Asus_Types.h"

#define ASUS_NUM_VALVES      (4U)
#define ASUS_ENABLE_MAGIC    (0xA55AU)
#define ASUS_ENABLE_INVERSE  (0x5AA5U)
#define ASUS_OK              (0U)
#define ASUS_NOT_OK          (1U)
#define ASUS_HOLD            (2U)

static uint16 Asus_EnableWord;
static uint16 Asus_EnableInvWord;

static void Asus_EnterPassiveHold(void)
{
    uint8 idx;
    Asus_EnableWord = 0U;
    Asus_EnableInvWord = 0xFFFFU;
    for (idx = 0U; idx < ASUS_NUM_VALVES; ++idx) {
        /* Hardware default de-energised closes each air-spring valve */
    }
}

uint8 Asus_ValveGate_50ms(const Asus_RawReqType *req,
                          uint16 height_state,
                          uint16 supply_state,
                          uint16 envelope_status,
                          uint16 e2e_status)
{
    uint8 idx;

    if ((req == NULL_PTR) || (e2e_status != E2E_OK) ||
        (envelope_status != ASUS_ENVELOPE_OK)) {
        Asus_EnterPassiveHold();
        Dem_ReportErrorStatus(DEM_EVENT_ASUS_E2E, DEM_EVENT_STATUS_FAILED);
        return ASUS_NOT_OK;
    }
    if ((height_state != ASUS_HEIGHT_OK) || (supply_state != ASUS_SUPPLY_OK)) {
        Asus_EnterPassiveHold();
        Dem_ReportErrorStatus(DEM_EVENT_ASUS_PLAUS, DEM_EVENT_STATUS_FAILED);
        return ASUS_HOLD;
    }
    for (idx = 0U; idx < ASUS_NUM_VALVES; ++idx) {
        if (req->ValveOpenMs[idx] > ASUS_VALVE_MAX_MS) {
            Asus_EnterPassiveHold();
            Dem_ReportErrorStatus(DEM_EVENT_ASUS_VALVE, DEM_EVENT_STATUS_FAILED);
            return ASUS_NOT_OK;
        }
    }
    Asus_EnableWord = ASUS_ENABLE_MAGIC;
    Asus_EnableInvWord = ASUS_ENABLE_INVERSE;
    return ASUS_OK;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **ASIL-B is an open HARA item, not a settled classification (D2 `G6`).** A 48 V active-chassis actuator family produces up to 1,400 Nm roll torque and is subject to UN R79 Annex 4 Auxiliary Steering Equipment failure tests at 100 m radius / 80 km/h; `ECU-CH-ASUS` is a pneumatic ride-height function, but its authority envelope still needs OEM HARA re-derivation ([D2 web evidence §4 G6](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26; [UN R79 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26). `B(B)+QM(B)` or `A(B)+A(B)` decomposition credit requires proven independence and dependent-failure analysis ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26).
- **Production active chassis is central coordinator plus axle-local 48 V controllers, not isolated ZCU boxes.** Public 48 V active-suspension evidence gives a 5 ms command cycle, 12 V Terminal 30 networking, 48 V Terminal 40 power and ~2.0 kW brief motor peaks; the 12 V / 48 V shared-eFuse common-cause risk is D2 gap `G13` ([D2 web evidence §1.4 `[R25]`](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Do not attribute active-roll torque figures to `ECU-CH-ASUS` pneumatic levelling.
- **ZCU hosting requires freedom-from-interference evidence (D2 `G4`).** ISO 26262-9:2018 Clause 6 defaults to inheriting the highest ASIL when coexistence is unproven, and ISO 26262-6:2018 7.4.9 requires MPU-equivalent hardware support plus integration evidence for higher-ASIL partitioning; passive-safe valve-closed hardware default is essential.
- **E2E is detection-only and LIN is not an E2E-protected safety bus.** CAN FD VDC/coordinator PDUs need AUTOSAR E2E P05 + consumer timeout and MaxDeltaCounter supervision, while LIN height frames need explicit timeout, range and plausibility checks ([AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26).
- **The 50 ms ride-height cycle and 50 ms safe-state reaction are assumptions**; only the 5 ms active-chassis command cycle is sourced from `[R25]`. Per-goal FTTI must be HARA- and HIL-derived (D2 `G11`).

## References

1. UN Regulation No. 79, Steering equipment (2025/3, incl. Annex 4 Auxiliary Steering Equipment failure conditions) — [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) — accessed 2026-12-26.
2. ISO 26262-9:2018 — ASIL decomposition Table 1, coexistence Clause 6, dependent failures Clause 7 — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
3. ISO 26262-6:2018 — Software-level development, 7.4.8–7.4.9 partitioning and freedom from interference — [ISO 26262-6:2018 PDF mirror](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) — accessed 2026-12-26.
4. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
5. AUTOSAR FO R24-11 — E2E Protocol Specification (Profile 4 / Profile 5) — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); AUTOSAR FO Security Overview — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
6. NHTSA 48 V active suspension technical service bulletin (5 ms control signals, 12 V Terminal 30 / 48 V Terminal 40 split, ~2.0 kW peak motor) — [static.nhtsa.gov PDF](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf) — accessed 2026-12-26.
7. ISO/SAE 21434:2021 — [iso.org](https://www.iso.org/standard/70918.html); UN R10 EMC and UN R155 / UN R156 — [unece.org vehicle regulations](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
8. Repository baselines and D2 evidence — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA re-derivation for active-chassis ASIL classification (`G6`), item-level `SG-CH-05`, per-goal FTTI / FDTI / FRTI and MPU FFI evidence (`G4`) are not public: ASIL-B, 50 ms control and safe-state timing are *(illustrative)* / *(assumption)*.
- All DTC hex codes (`C1C00`–`C1C04`, `B1342`, `U0121`, `U0293`, `U0300`), E2E Data IDs, SecOC freshness values, height deadband, valve open-time map, compressor thermal curve and power budgets are *(illustrative)* / *(assumption)*.
- 12 V / 48 V shared-eFuse and DC/DC common-cause analysis (`G13`), central chassis platform authority split with `ECU-CH-ARS` / `SCM` / `CDC` and ZCU-RL/RR hosting boundaries require D2 system-level integration agreement.

