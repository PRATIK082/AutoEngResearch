# ECU-BD-SUNSH ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sunsh.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sunsh.md).

# ECU-BD-SUNSH — Power Sunshade / Panoramic Roof ECU: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-SUNSH` · **Canonical name:** Power Sunshade / Panoramic Roof ECU · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `DERIVED`, hosted in `ZCU-FL`, `S32K3` SoC class, `LIN`, `QM` *(ASIL-B if trap hazard)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5, row `ECU-BD-SUNSH`).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Every numeric value is tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. Normative anti-pinch limits — 4–200 mm opening, reverse before squeezing force exceeds 100 N, reversal travel options (≥50 mm more open / initial position under UN R21 / GB 11552; initial position, ≥125 mm more open or 200 mm rod clearance under FMVSS 118 S5.2), test rod stiffness (10 ± 0.5 N/mm under UN R21 / GB 11552; ≥65 N/mm for rods ≤25 mm and ≥20 N/mm for rods >25 mm under FMVSS 118 S8.1) — are sourced to [Ref 1, Ref 2, Ref 3, Ref 4]. `QM` is the catalogue allocation; an OEM HARA may raise trap-hazard reversal to ASIL A or B (published window HARA indicates ASIL A for "avoid unintended closing" [Ref 14]). DTC hex codes, current thresholds, Hall resolution and task periods are *(illustrative)* pending bench calibration.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-SUNSH` is a **logical ECU function** for the power sunshade and panoramic-roof shade drive: a permanent-magnet DC motor with H-bridge power stage, Hall travel sensor, motor-current shunt and leading-edge pinch strip terminates at a local roof mechatronic node on LIN, while command arbitration, roof/shade interlock and diagnostics execute in `ZCU-FL` [D4 domain derivation](../domains/04-body-comfort-lighting.md) §5.6 and [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. The anti-pinch reversal loop must close inside the roof motor node or adjacent ZCU I/O island — never across `HPC-CENTRAL` or 1000BASE-T1 [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2, G-11.

1. **Command and interlock.** Roof switch or authenticated comfort command enters `SWC-BD-SUNSH-COORD`, which checks `VehicleState`, KL15/load-shed state, roof-panel position from `ECU-BD-SRF` and tint level from `ECU-BD-SG` before enabling shade motion. Simultaneous conflicting roof/shade/tint motion is prevented by an arbitration table *(illustrative)*.
2. **Local closed-loop drive.** `SWC-BD-SUNSH-DRIVE` runs a 5 ms H-bridge control task with soft start/stop, Hall-based travel and end-stop learning, stall detection and thermal derating; motor current is plausibility-checked against Hall velocity and supply voltage [D4 derivation](../domains/04-body-comfort-lighting.md) §5.8.
3. **Anti-pinch sensing and reversal.** `SWC-BD-SUNSH-PINCH` fuses leading-edge pinch-strip capacitance/resistance, motor-current rise and Hall velocity collapse. Within the 4–200 mm closing zone it commands H-bridge cut-off and reversal before squeezing force exceeds 100 N, and reverses to a compliant open position (≥50 mm more open under UN R21 / GB 11552; ≥125 mm more open, initial position or 200 mm rod clearance under FMVSS 118 S5.2) [Ref 1, Ref 2, Ref 3, Ref 4].
4. **Bump-vs-pinch discrimination.** Road-bump and temperature/ageing compensation follow QC/T 1210-2024 paras 4.1–4.2 at 9–16 V and −30 °C to +80 °C, preventing nuisance reversal while preserving test-rod detection [Ref 5].
5. **Fail-safe and de-rated operation.** On pinch-strip fault, Hall no-progress, current-sense saturation or LIN frame timeout, one-touch auto-close is inhibited and only manual (continuous-held) close remains *(illustrative OEM policy)*; on hard fault the H-bridge is cut off and a `Dem` event is stored. If the shade is a legally in-scope roof panel in a given market, the fail-safe state is **open / stop** with no automatic closing [Ref 1, Ref 3].
6. **Diagnostics and calibration.** `SWC-BD-DIAG` provides UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` over the `ZCU-FL` DoIP/CAN FD path and UDSonLIN `0x3C`/`0x3D` to the roof node, with `0x27` SecurityAccess or `0x29` Authentication gating anti-pinch threshold writes [Ref 10, Ref 11].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-SUNSH` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / local edge loop.** Anti-pinch reversal FTTI (detection-to-H-bridge cut-off ≤20 ms, reversal command ≤100 ms *(assumption)*) closes in the roof motor node or `ZCU-FL` I/O island [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3; no discrete central safety ECU is created by the shade function until OEM HARA confirms ASIL A/B. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** H-bridge, Hall/current/pinch-strip acquisition and LIN commander channel are physically local to the roof mechanism and `ZCU-FL` [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** `HPC-CENTRAL` may host comfort choreography and tint coordination via SOME/IP; anti-pinch and end-stop safety never depend on central compute. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** Shade command arbitration can mirror in the peer ZCU, but the high-current H-bridge and pinch strip cannot be host-swapped at runtime without duplicated power stages (G-11 [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md)). |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy roof/shade modules with validated pinch calibration may persist behind the `ZCU-FL` LIN gateway during phased migration; new shade logic is partitioned under G2. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary host for command arbitration, diagnostic gateway and shadowing; roof/sunshade mechatronic node with local H-bridge, Hall and pinch strip on LIN 2.2A *(assumption)* [catalogue baseline, D4 web-evidence G-02]. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM and ADC/comparator inputs; local roof node uses a compact LIN MCU with integrated H-bridge driver *(assumption)*. |
| **Software stack** | AUTOSAR CP R26-11 (published 2026-12-01 [Ref 1]), implemented with R24-11-compatible BSW contracts: Application SWCs → RTE → `Com`, `PduR`, `LinIf`/`LinTp`, `CanIf`/`CanTp`, `E2EXf`, `Dcm`, `Dem`, `NvM`, `WdgM`, `FiM` → MCAL `Adc`, `Dio`, `Pwm`, `Gpt`, `Lin`, `Can` [Ref 9, Ref 10, Ref 11]. No AP/DDS partition is required in the local reversal loop. |
| **Networks** | LIN 2.2A / ISO 17987 at 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes, PID parity, enhanced checksum on signal frames and classic checksum on `0x3C`/`0x3D`; CAN FD zone/trunk 500 kbit/s arbitration / 2 Mbit/s data with E2EXf and SecOC on comfort commands; 1000BASE-T1 + SOME/IP + DoIP diagnostics *(assumption)* [Ref 12, Ref 13]. |
| **Supply envelope (12 V)** | Normative operating voltage 9–16 V for QC/T 1210-2024 sunroof anti-pinch validation [Ref 5]; hardware qualification to ISO 16750-2:2023 code A 6–16 V DC continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle architecture [Ref 15]. LV 124 E-01..E-23 OEM-derived tests (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 16]. |
| **Quiescent current** | µA-class per-ECU sleep allocation (*sourced target* <100 µA at 12 V after 2 h soak [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3, G-01); low-IQ LDO <3 µA typical *(sourced silicon class)* [Ref 17]. The 01c mA-class ZCU allocation remains an open reconciliation item. |
| **Thermal / EMC** | QC/T 1210-2024 operating ambient −30 °C to +80 °C [Ref 5]; H-bridge derate start at 110 °C and cut-back at 125 °C *(illustrative)*; ISO 16750-2 excludes EMC [Ref 15], so emissions/immunity are qualified separately under CISPR 25, ISO 11452 and UN R10. |
| **Safety / security** | QM catalogue allocation, ASIL-B *(illustrative)* if OEM HARA classifies roof/shade trap hazard; security P1 *(assumption)* under ISO/SAE 21434 TARA and UN R155 CSMS because a forged close command can create a pinch hazard [Ref 14, Ref 18]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-SUNSH` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Single sliding fabric sunshade, no panoramic tilt panel, no smart glass | `SWC-BD-SUNSH-DRIVE` uses single-motor map; `SWC-BD-SUNSH-COORD` disables roof-panel interlock by coding |
| `VAR-PSUV-001` (premium SUV) | Panoramic two-panel shade + sliding/tilting roof panel + electrochromic tint | Full multi-panel Hall map, roof/shade/tint interlock table, per-panel pinch calibration |
| `VAR-CVAN-001` (commercial van) | 24 V ISO 16750-2 code E supply, no roof/shade fitted | Configuration gate disables H-bridge outputs at init; `SWC-BD-DIAG` reports `SHADE_NOT_FITTED` |

### 1.5 Diagram — logical and physical roof/shade topology

```mermaid
flowchart TD
  SW["Roof switch and HPC-CENTRAL comfort command"] -->|"SOME/IP and CAN FD"| COORD["SWC-BD-SUNSH-COORD"]
  BCM["ECU-BD-BCM VehicleState and ShedCommand"] --> COORD
  SRF["ECU-BD-SRF sunroof panel state"] -->|"LIN and CAN FD"| COORD
  SG["ECU-BD-SG smart glass tint state"] -->|"LIN"| COORD
  COORD -->|"SunshadeCmd with E2E"| DRIVE["SWC-BD-SUNSH-DRIVE"]
  DRIVE -->|"H-bridge PWM"| MOTOR["Shade DC motor and gearbox"]
  MOTOR --> HALL["Hall travel and end-stop switches"]
  MOTOR --> CUR["Motor current shunt"]
  STRIP["Leading-edge pinch strip"] --> PINCH["SWC-BD-SUNSH-PINCH"]
  CUR --> PINCH
  HALL --> PINCH
  PINCH -->|"ReverseCmd and cut-off"| DRIVE
  PINCH -->|"Pinch event and snapshot"| DIAG["SWC-BD-DIAG"]
  DRIVE --> DIAG
  DIAG --> TST["Authorised tester via DoIP and UDSonLIN"]
  HALL --> COORD
```

Traces: `REQ-SUNSH-FN-001`..`003`, `REQ-BD-FN-002`, `UC-BD-07`.

### 1.6 Diagram — power, signal and local redundancy topology

```mermaid
flowchart LR
  BAT["KL30 battery and H-bridge supply"] --> HS["Dual high-side and low-side H-bridge"]
  BAT --> SBC["ZCU-FL SBC and independent watchdog"]
  SBC --> MCU["Roof node MCU and ZCU-FL S32K3"]
  STRIP["Pinch strip analogue channel"] --> COMP["Hardware comparator cut-off"]
  CUR["Current shunt"] --> COMP
  COMP --> HS
  MCU -->|"5 ms safety task"| HS
  MCU --> HALL["Hall and end-stop acquisition"]
  HALL --> MCU
  COMP -->|"Fault latch"| MCU
  HS --> MOT["Shade motor"]
  SBC -->|"Watchdog reset"| HS
  MOT --> MAN["Manual emergency shade release and mechanical override"]
```

Traces: `REQ-SUNSH-SF-002`, `REQ-SUNSH-EN-003`; hardware comparator cut-off is independent of software [Ref 1, Ref 3].

### 1.7 Diagram — operating modes and state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "INIT_HALL_LEARN" as INIT_HALL_LEARN
  state "IDLE_CLOSED_OR_OPEN" as IDLE_CLOSED_OR_OPEN
  state "CLOSING_AUTO" as CLOSING_AUTO
  state "CLOSING_MANUAL" as CLOSING_MANUAL
  state "OPENING" as OPENING
  state "PINCH_REVERSE" as PINCH_REVERSE
  state "STALL_OR_THERMAL" as STALL_OR_THERMAL
  state "PINCH_FAULT" as PINCH_FAULT
  [*] --> SLEEP
  SLEEP --> INIT_HALL_LEARN: "Wake and power-mode OK"
  INIT_HALL_LEARN --> IDLE_CLOSED_OR_OPEN: "End-stops learned or NVM valid"
  INIT_HALL_LEARN --> PINCH_FAULT: "Hall or end-stop implausible"
  IDLE_CLOSED_OR_OPEN --> CLOSING_AUTO: "One-touch close and all interlocks clear"
  IDLE_CLOSED_OR_OPEN --> CLOSING_MANUAL: "Continuous switch held and pinch fault present"
  IDLE_CLOSED_OR_OPEN --> OPENING: "Open command"
  CLOSING_AUTO --> PINCH_REVERSE: "Obstacle in 4 to 200 mm zone"
  CLOSING_MANUAL --> PINCH_REVERSE: "Hardware comparator or pinch-strip trip"
  CLOSING_AUTO --> STALL_OR_THERMAL: "Stall or thermal derate limit"
  OPENING --> IDLE_CLOSED_OR_OPEN: "Full open or command released"
  PINCH_REVERSE --> IDLE_CLOSED_OR_OPEN: "Compliant reopen travel achieved"
  STALL_OR_THERMAL --> IDLE_CLOSED_OR_OPEN: "Fault cleared and calibrated retry"
  PINCH_FAULT --> SLEEP: "One-touch inhibited, Dem stored"
```

Traces: `REQ-SUNSH-FN-002`, `REQ-SUNSH-SF-001`, `REQ-SUNSH-SF-003`; reversal travel normative [Ref 1, Ref 2, Ref 3, Ref 4].

---

## 2. Use-Case Catalogue (5 `UC-SUNSH-*`)

All ASIL tags, budgets, debounce values and current thresholds are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-SUNSH-01` | One-touch shade close with anti-pinch reversal | Roof switch pull, KL15 RUN, pinch strip healthy, roof/shade interlocks clear | `SWC-BD-SUNSH-DRIVE`, `SWC-BD-SUNSH-PINCH` | QM / ASIL-B if trap hazard *(illustrative)* | Stop and reverse before force >100 N in 4–200 mm opening; reopen ≥50 mm (UN R21/GB 11552) or ≥125 mm / initial position / 200 mm rod clearance (FMVSS 118 S5.2) | `UC-BD-07`, `REQ-BD-FN-002`, `REQ-BODY-WIN-002` |
| `UC-SUNSH-02` | Road-bump and wet/ageing discrimination | Vehicle on rough road, −30 °C to +80 °C, 9–16 V | `SWC-BD-SUNSH-PINCH`, `SWC-BD-SUNSH-DRIVE` | QM / ASIL-B interface *(illustrative)* | Current/strip burst classified as bump, no nuisance reversal; genuine rod still triggers reversal | QC/T 1210-2024 paras 4.1–4.2 [Ref 5] |
| `UC-SUNSH-03` | Roof, shade and tint interlock with load shed | `ECU-BD-SRF` panel moving, `ECU-BD-SG` tint ramping, cold-crank `ShedCommand` | `SWC-BD-SUNSH-COORD` | QM / P1 | Shade motion deferred or reversed to avoid simultaneous trap; comfort shade shed before lighting and unlock | `REQ-BD-IF-002`, `REQ-BD-EN-004` |
| `UC-SUNSH-04` | Pinch-strip or Hall fault limp-home | Strip open/short, Hall no-progress, current-sense saturation or LIN timeout | `SWC-BD-SUNSH-PINCH`, `SWC-BD-DIAG` | QM / ASIL-B if trap *(illustrative)* | H-bridge cut-off, one-touch auto-close disabled, manual close retained *(illustrative)*, `Dem` snapshot | `REQ-BD-DI-003`, `REQ-BD-SF-004` |
| `UC-SUNSH-05` | Diagnostics, end-stop learning and anti-pinch calibration | Authorised tester via DoIP/UDSonLIN, EOL or service | `SWC-BD-DIAG` | QM / security P1 | `0x31` pinch self-test and Hall learn; `0x2E` threshold write gated behind `0x27`/`0x29`; `0x19` snapshots | `REQ-BD-DI-001`..`004`, `REQ-BD-CF-004` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical D4 IDs; `REQ-SUNSH-*` are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*`, `UC-BD-*` identifiers. Status gates: **Status**: Approved.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-FN-001` | SYS.1 | On an authorised one-touch close command, the shade shall move under closed-loop Hall/current control and stop and reverse before squeezing force exceeds 100 N on a 4–200 mm test rod in the closing zone **Implements**: `DOM-BD-001`. | Normative anti-pinch protection (FMVSS 118 S5.1; UN R21 5.8.3.1.1; GB 11552 4.8.3.1; QC/T 1210-2024 4.2.2) [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-FN-002`, `REQ-BODY-WIN-001`..`010`, `REQ-BODY-WIN-002`, `UC-BD-07` | Bench pinch-force test with 10 ± 0.5 N/mm and FMVSS 118 S8.1 rods, HIL, vehicle test | `UC-SUNSH-01` |
| `REQ-SUNSH-FN-002` | SWE.1 | After reversal, the shade shall open to at least the initial closing position, ≥50 mm more open (UN R21 / GB 11552), or ≥125 mm more open / 200 mm rod clearance (FMVSS 118 S5.2), as selected by market coding **Implements**: `REQ-SUNSH-FN-001`. | Guarantee usable clearance after a pinch event [Ref 1, Ref 2, Ref 3, Ref 4]. | QM / ASIL-B if trap *(illustrative)* | `REQ-BODY-WIN-002`, `REQ-BD-CF-003` | Rod-clearance bench test and market-coding regression | `UC-SUNSH-01` |
| `REQ-SUNSH-FN-003` | SWE.1 | On pinch-strip open/short, Hall no-progress, current-sense fault or LIN timeout, the function shall cut the H-bridge, disable one-touch auto-close, retain manual close *(illustrative)* and report a `Dem` event without disabling roof-panel anti-pinch in `ECU-BD-SRF`. | Fail-safe isolation without collateral loss of roof safety. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-SF-004`, `REQ-BD-DI-003`, `REQ-BD-IF-003` | Bench fault injection and HIL cross-function check | `UC-SUNSH-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-PT-001` | SYS.2 | Detection-to-H-bridge cut-off ≤20 ms and reversal command ≤100 ms *(assumption)*, with anti-pinch loop executed in the 5 ms local safety task and WCET <= 30 % of period *(illustrative)*; regulations limit force and travel, not time [Ref 1, Ref 3]. | Close the reversal FTTI inside the roof I/O island [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-PT-001`, `REQ-BD-PT-003`, `REQ-BD-SF-002` | HIL timing trace and worst-case WCET measurement | `UC-SUNSH-01`, `UC-SUNSH-02` |
| `REQ-SUNSH-PT-002` | SWE.2 | LIN 2.2A commander slots 20–100 ms with 150 ms frame timeout and 10–20 ms polling of the private roof motor sub-bus *(illustrative)*; LIN dominant wake pulse 250 µs–5 ms and ≤20 kbit/s / 8 data bytes are normative [Ref 12, Ref 13]. | Deterministic local communication and detection. | QM / P2 | `REQ-BD-PT-003`, `REQ-BD-IF-003` | LIN schedule trace and conformance test | `UC-SUNSH-03`, `UC-SUNSH-04` |
| `REQ-SUNSH-PT-003` | NFR | Shade-attributable parked current shall target <100 µA per 12 V ECU after 2 h soak (*sourced target* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3, G-01); low-IQ LDO <3 µA typical *(sourced silicon class)* [Ref 17]; verify with LV 124 E-19 [Ref 16]. | Prevent battery discharge from the always-on roof node. | QM / P1 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | E-19 bench measurement over 12 h after 2 h soak | `UC-SUNSH-03` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-SF-001` | SYS.1 | Safety Goal: prevent trap/pinch injury from unintended shade closing; ASIL to be fixed by OEM HARA (published window HARA yields ASIL A [Ref 14]), with UN R21 / GB 11552 / FMVSS 118 performance criteria mapped into FSR/TSR [Ref 1, Ref 2, Ref 3] **Status**: Approved. | Separate regulatory performance conformance from ISO 26262 ASIL attribution (G-03). | QM / ASIL-A or B pending HARA *(illustrative)* | `REQ-BD-SF-001`, `HAZ-BD-001`, `REQ-BODY-WIN-002` | HARA/FTA/FMEA sign-off and regulatory witness test | `UC-SUNSH-01`, `UC-SUNSH-04` |
| `REQ-SUNSH-SF-002` | SYS.2 | TSR: pinch-strip + current + Hall plausibility with independent hardware comparator cut-off, dual-inverted H-bridge enable, E2E CRC + counter + Data-ID on `SunshadeCmd` and WdgM alive supervision; safe state = H-bridge off and shade open/stopped [Ref 9, Ref 22]. | Detect random and systematic faults and ensure freedom from interference with QM comfort runnables per ISO 26262-9 [Ref 22]. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-003`, `REQ-BD-IF-004` | Fault injection on strip, current, CRC, counter and watchdog | `UC-SUNSH-01`, `UC-SUNSH-04` |
| `REQ-SUNSH-SF-003` | SWE.1 | SSR: an absent or invalid `SunshadeCmd` shall never assert closing motion; a pinch-strip fault shall always inhibit one-touch auto-close; the H-bridge comparator cut-off shall act without MCU software involvement **Implements**: `REQ-SUNSH-SF-002`. | Fail-safe rather than fail-dangerous on communication or sensor loss. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-SF-003`, `REQ-BD-SF-004` | Unit fault injection and HIL strip/comparator test | `UC-SUNSH-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-SE-001` | SYS.2 | `SunshadeCmd` over CAN FD and LIN shall carry SecOC MAC + freshness (CAN FD) and E2E CRC + counter (LIN/RTE); replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 9, Ref 10]. | A forged close command can cause physical pinch injury. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-SUNSH-01`, `UC-SUNSH-04` |
| `REQ-SUNSH-SE-002` | SWE.1 | Protected diagnostic writes to anti-pinch force thresholds, reversal travel and Hall calibration shall require `0x27` SecurityAccess or `0x29` Authentication first (ISO 14229-1:2026: `0x27` = SecurityAccess, `0x29` = Authentication); keys reside in HSM storage with anti-rollback [Ref 11, Ref 18]. | Block tampering that would defeat the 100 N limit. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS auth bypass test and signed-rollback test | `UC-SUNSH-05` |
| `REQ-SUNSH-SE-003` | SWE.2 | Diagnostic routing activation and SOME/IP service offers shall be authenticated; security events shall be forwarded to `ECU-SY-SEC` without exporting key material; OTA/RXSWIN shall comply with UN R156 01 series [Ref 18, Ref 23]. | Bound external attack surface and preserve update integrity. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Penetration test and update rollback test | `UC-SUNSH-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-DI-001` | SYS.2 | The function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x31`, `0x19`, `0x14` via the `ZCU-FL` Dcm/DoIP gateway with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 10, Ref 11]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002` | UDS conformance suite and timing measurement | `UC-SUNSH-05` |
| `REQ-SUNSH-DI-002` | SWE.2 | Roof node diagnostics shall use `0x3C` master request / `0x3D` slave response with NAD 0x00 reserved for go-to-sleep, 0x01–0x7D physical, 0x7E functional single-frame only and classic checksum; commander shall detect schedule starvation [Ref 11, Ref 12, Ref 13]. | Reach the roof motor node for pinch calibration and fault readback. | QM / P1 | `REQ-BD-DI-002`, `REQ-BD-CF-002` | UDSonLIN segmentation and starvation fault test | `UC-SUNSH-05` |
| `REQ-SUNSH-DI-003` | SWE.3 | DTCs shall snapshot battery voltage, ambient/junction temperature, motor current, Hall position, pinch-strip status and reversal distance; `0x31` RoutineControl shall cover pinch-strip self-test, end-stop learning and reversal travel check with checksummed NVM result *(DTC hex codes illustrative)* [Ref 10, Ref 11]. | Traceable field diagnosis and regulatory EOL witness. | QM / P2 | `REQ-BD-DI-003`, `REQ-BD-DI-004` | Fault injection plus `0x19` snapshot readback | `UC-SUNSH-01`, `UC-SUNSH-04` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` through a configuration gate that disables absent motors/strips at init; invalid CRC defaults to H-bridge safe-off with no auto-close. | One binary across variants and deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix and NVM CRC corruption test | `UC-SUNSH-03` |
| `REQ-SUNSH-CF-002` | SWE.2 | LDF, NAD tables, Hall travel scale, current/temperature compensation curves and market reversal policy (UN R21 / GB 11552 ≥50 mm vs FMVSS 118 S5.2 ≥125 mm or 200 mm rod clearance) shall be CRC-protected data sets generated from canonical D4 topology [Ref 1, Ref 2, Ref 3, Ref 4, Ref 12]. | Regulatory compliance by configuration without forking reversal mechanism source. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and market-coding regression | `UC-SUNSH-01`, `UC-SUNSH-05` |
| `REQ-SUNSH-CF-003` | SWE.3 | 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits (10–32 V, 36 V / 60 min) rather than 9–16 V QC/T 1210-2024 or 12 V code A limits [Ref 5, Ref 15]. | Prevent mis-qualified electrical stress limits. | QM / P2 | `REQ-BD-EN-001`, `REQ-BD-CF-003` | 24 V bench supply and coding check | `UC-SUNSH-03` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-IF-001` | SYS.2 | CAN FD `SunshadeCmd`, `SunshadeStatus`, `PinchEvent` and `VehicleState` I-PDUs shall use little-endian byte order unless a service contract states otherwise, RTE-invoked `E2EXf` CRC/counter/Data-ID [Ref 9] and SecOC MAC + freshness on close commands [Ref 10]. | Interoperable, tamper-evident zone communication. | QM / ASIL-B interface *(illustrative)* | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-SUNSH-01` |
| `REQ-SUNSH-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders and classic checksum for `0x3C`/`0x3D`; `SunshadeCmd` and `PinchReverse` add a payload counter *(illustrative)* [Ref 12, Ref 13]. | Detect corrupted or stale local roof data. | QM / ASIL-B interface *(illustrative)* | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-SUNSH-01`, `UC-SUNSH-05` |
| `REQ-SUNSH-IF-003` | SWE.1 | `RoofPanelState` (`ECU-BD-SRF`), `TintLevel` (`ECU-BD-SG`) and `VehicleState`/`ShedCommand` over SOME/IP + SD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; 300 ms timeout *(illustrative)* shall hold shade stopped/open; E2E-valid `CrashUnlockReq` from `ECU-BD-BCM` inhibits all closing motion. | Preserve safe state on service loss and post-crash escape. | QM / ASIL-B interface *(illustrative)* | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Network fault injection and E2E status check | `UC-SUNSH-03` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-EN-001` | HWE | Anti-pinch function shall operate over 9–16 V and −30 °C to +80 °C and discriminate road bumps from pinch [Ref 5]; hardware shall meet ISO 16750-2:2023 code A 6–16 V, 18 V / 60 min, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient and load dump test A or B; 24 V variant uses code E 10–32 V [Ref 15]. | Electrical stress survival without unsafe output state. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification, environmental chamber and functional status check | `UC-SUNSH-02`, `UC-SUNSH-03` |
| `REQ-SUNSH-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 16]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 15]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-SUNSH-02`, `UC-SUNSH-03` |
| `REQ-SUNSH-EN-003` | HWE | H-bridge and motor driver shall derate on junction-temperature rise and cut back before thermal shutdown *(derate 110 °C / cut-off 125 °C illustrative)*, survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 16], and provide hardware comparator current cut-off independent of MCU software. | Prevent thermal damage and preserve anti-pinch actuation. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber load test and comparator trip measurement | `UC-SUNSH-01`, `UC-SUNSH-04` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SUNSH-001` | D4 domain intent: powered sunshade/panoramic shade comfort with normatively bounded anti-pinch reversal, roof/tint interlock, µA-class sleep and diagnostic service **Implements**: `DOM-BD-001` | `ATP-SUNSH-001` (Acceptance Test Plan) | Vehicle-level comfort, regulatory witness and customer acceptance | `REQ-SUNSH-FN-001`..`003`, `UC-BD-07` | **Status**: Approved |
| `SYS.1` | `SYS1-SUNSH-001` | Vehicle functional and safety goals: reverse before >100 N in 4–200 mm, compliant reopen travel, roof/shade/tint interlock, HARA-based ASIL attribution [Ref 1, Ref 2, Ref 3, Ref 4, Ref 14] | `ATP-SUNSH-002` (Vehicle Acceptance) | UN R21 / GB 11552 / FMVSS 118 / QC/T 1210-2024 test-rod witness and HARA validation | `REQ-SUNSH-FN-001`, `REQ-SUNSH-SF-001` | **Status**: Approved |
| `SYS.2` | `SYS2-SUNSH-001` | Allocation to `ZCU-FL` + local roof LIN motor node, 5 ms local reversal loop, E2EXf/SecOC, FTTI ≤100 ms *(assumption)*, G1/G2/G4 gates | `STP-SUNSH-001` (System Test Plan) | HIL pinch fault injection, reversal timing, interlock matrix, cold-crank shed | `REQ-SUNSH-PT-001`, `REQ-SUNSH-SF-002`, `REQ-SUNSH-IF-001` | **Status**: Approved |
| `HAZ` | `HAZ-SUNSH-001` | HARA / FTA / FMEA for trap, unintended closing, thermal runaway and SEooC-FFI assumptions toward `ECU-BD-SRF` and `ECU-BD-BCM` *(illustrative)* | ISO 26262 safety review | Confirm QM vs ASIL A/B and FFI criteria [Ref 14, Ref 22] | `REQ-SUNSH-SF-001`..`003` | **Status**: Approved |
| `HWE` | `HWE-SUNSH-001` | H-bridge, current shunt, Hall/end-stop, pinch-strip analogue comparator, LIN/CAN FD transceivers, SBC watchdog, ISO 16750-2 / QC/T 1210-2024 limits | `STP-SUNSH-002` (Hardware Integration Test) | Bench electrical stress, E-19/E-22, comparator trip, −30 °C to +80 °C chamber | `REQ-SUNSH-EN-001`..`003`, `REQ-SUNSH-PT-003` | **Status**: Approved |
| `SWE.1` | `SWE1-SUNSH-001` | Software safety and security requirements: dual-inverted enable, E2E/SecOC rejection, pinch-strip inhibit, comparator independence, Dem reporting | `ITP-SUNSH-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, pinch and watchdog verification | `REQ-SUNSH-SF-003`, `REQ-SUNSH-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-SUNSH-001` | AUTOSAR CP R26-11 SWC partitioning, RTE/VFB ports, 5 ms drive/pinch + 10 ms coord/diag scheduling, BSW E2EXf/SecOC/Dcm/Dem/NvM/WdgM mapping [Ref 1, Ref 9, Ref 10, Ref 11] | `ITP-SUNSH-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-SUNSH-PT-002`, `REQ-SUNSH-DI-002`, `REQ-SUNSH-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SUNSH-001` | Module/detailed design: per-SWC state machines, bump-vs-pinch classifier, reversal trajectory table, bounded loops and error return codes | `UTP-SUNSH-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-SUNSH-FN-002`, `REQ-SUNSH-DI-003`, `REQ-SUNSH-CF-001` | **Status**: Approved |
| `SWE.4` | `SWE4-SUNSH-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted H-bridge enable and explicit init | `UTP-SUNSH-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-SUNSH-SF-002`, `REQ-SUNSH-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-SUNSH-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-SUNSH-001`/`002`, `HAZ-SUNSH-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-SUNSH-001`, `STP-SUNSH-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-SUNSH-001` | HARA / FTA / FMEA with SEooC-FFI caveats | Feeds `SYS1-SUNSH-001` goals and `SYS2-SUNSH-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-SUNSH-001`, `ITP-SUNSH-001`/`002` | Software architectural design + integration test specs | **Implements**: `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-SUNSH-001`, `UTP-SUNSH-001`/`002` | Module design + unit test specs | **Implements**: `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-SUNSH-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — anti-pinch detection, reversal and diagnostic sequence

```mermaid
sequenceDiagram
  participant "Roof Switch and HPC" as HMI
  participant "SWC-BD-SUNSH-COORD" as COORD
  participant "SWC-BD-SUNSH-DRIVE" as DRIVE
  participant "H-bridge Hall Strip and Current" as HW
  participant "SWC-BD-SUNSH-PINCH" as PINCH
  participant "Dem and Dcm" as DEM
  HMI->>COORD: "SunshadeCmd one-touch close with E2E"
  COORD->>DRIVE: "Interlocks clear, close enable with dual-inverted word"
  DRIVE->>HW: "H-bridge PWM soft start"
  HW-->>PINCH: "Hall travel, current rise and strip contact"
  PINCH->>PINCH: "4 to 200 mm zone and bump-vs-pinch check"
  alt "Obstacle detected"
    PINCH->>HW: "Hardware comparator cut-off and reverse direction"
    PINCH->>DRIVE: "ReverseCmd target compliant reopen travel"
    PINCH->>DEM: "Dem pinch event with voltage temperature position snapshot"
    DRIVE-->>COORD: "SunshadeStatus reversed"
  else "Bump rejected and no obstacle"
    PINCH-->>DRIVE: "Continue close, pinch monitor active"
  end
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-002`, `REQ-SUNSH-PT-001`, `REQ-SUNSH-SF-002`.

---

## 5. Per-SWC Design (4 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | AUTOSAR partition | Core responsibility |
|---|---|---|---|---|
| `SWC-BD-SUNSH-DRIVE` | `SWC-BD-SUNSH-DRIVE` | QM / ASIL-B if trap | CP Application SWC, 5 ms safety task | H-bridge motor control, Hall travel, end-stop learning, stall and thermal protection |
| `SWC-BD-SUNSH-PINCH` | `SWC-BD-SUNSH-PINCH` | QM / ASIL-B if trap | CP Application SWC, 5 ms safety task | Pinch-strip/current/Hall fusion, bump discrimination, reversal trajectory |
| `SWC-BD-SUNSH-COORD` | `SWC-BD-BCM` client + roof/tint interlock | QM | CP Application SWC, 10 ms cyclic runnable | Power-mode, load shed, roof/shade/tint interlock and command validation |
| `SWC-BD-DIAG` | `SWC-BD-DIAG` | QM | CP Application SWC + Dcm/Dem client | UDS/UDSonLIN, DTC snapshots, calibration and variant coding |

---

### 5.1 `SWC-BD-SUNSH-DRIVE` — H-Bridge Motor Control and Travel Supervision

**Responsibility.** Convert validated `SunshadeCmd` and `ReverseCmd` into bounded H-bridge PWM with soft start/stop, Hall position feedback, end-stop learning and stall/thermal cut-back [Ref 5, Ref 15, Ref 16]. Interface: `SunshadeCmd`, `ReverseCmd`, `HallPulse`, `CurrentSense`, `DieTemp` → `MotorPwm`, `DualInvertedEnable`, `SunshadeStatus` [Ref 9, Ref 22].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  CMD["SunshadeCmd and ReverseCmd"] --> E2E["RTE E2EXf check"]
  CFG["NVM Hall scale and variant map"] --> POS["Hall position and end-stop estimator"]
  HALL["Hall pulses and end-stop switches"] --> POS
  CUR["Current shunt and die temperature"] --> SUP["Stall and thermal supervisor"]
  E2E --> ARB["Direction arbiter and soft start stop"]
  POS --> ARB
  SUP --> ARB
  ARB --> EN["Dual-inverted H-bridge enable"]
  EN --> PWM["H-bridge PWM pre-driver"]
  PWM --> MOT["Shade DC motor"]
  COMP["Hardware comparator cut-off"] --> PWM
  WDG["SBC independent watchdog"] --> EN
  ARB --> STATUS["SunshadeStatus and Dem reporting"]
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-SF-002`, `REQ-SUNSH-EN-003`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms drive runnable"] --> CFGOK["Variant and calibration CRC valid"]
  CFGOK -->|"No"| SAFE["H-bridge safe-off and Dem coding fault"]
  CFGOK -->|"Yes"| E2EOK["E2E CRC counter Data-ID OK"]
  E2EOK -->|"No"| HOLD["Hold stopped and Dem E2E fault"]
  E2EOK -->|"Yes"| ENDK["End-stop and Hall plausibility OK"]
  ENDK -->|"No"| POSF["Stop motion, Dem Hall no-progress"]
  ENDK -->|"Yes"| REV["ReverseCmd active"]
  REV -->|"Yes"| PWMREV["Cut off and drive reverse to compliant travel"]
  REV -->|"No"| STALL["Stall or overcurrent signature"]
  STALL -->|"Yes"| CUT["Hardware comparator cut-off and Dem stall"]
  STALL -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate and lighting comfort check"]
  TEMP -->|"No"| DRIVE["Dual-inverted enable and soft-start PWM"]
  DERATE --> CONF["Read back current Hall and die temperature"]
  DRIVE --> CONF
  CONF --> END["Publish SunshadeStatus to COORD and DIAG"]
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-003`, `REQ-SUNSH-EN-003`; thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (normal close, stall and reversal)

```mermaid
sequenceDiagram
  participant "SWC-BD-SUNSH-COORD" as COORD
  participant "SWC-BD-SUNSH-DRIVE" as DRIVE
  participant "H-bridge Hall and Current" as HW
  participant "SWC-BD-SUNSH-PINCH" as PINCH
  participant "Dem and Dcm" as DEM
  COORD->>DRIVE: "SunshadeCmd close with E2E"
  DRIVE->>HW: "Dual-inverted enable and soft-start PWM"
  HW-->>DRIVE: "Hall pulses and motor current"
  HW-->>PINCH: "Current rise and strip contact"
  PINCH->>DRIVE: "ReverseCmd before 100 N"
  DRIVE->>HW: "H-bridge cut-off and reverse PWM"
  HW-->>DRIVE: "Stall comparator trip on group"
  DRIVE->>DEM: "Dem_SetEventStatus stall with current and Hall snapshot"
  DRIVE-->>COORD: "SunshadeStatus reversed"
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-DI-003`, `REQ-SUNSH-SF-002`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "MOTOR_OFF" as MOTOR_OFF
  state "SOFT_START" as SOFT_START
  state "DRIVE_CLOSE" as DRIVE_CLOSE
  state "DRIVE_OPEN" as DRIVE_OPEN
  state "THERMAL_DERATE" as THERMAL_DERATE
  state "STALL_CUT" as STALL_CUT
  state "REVERSING" as REVERSING
  [*] --> MOTOR_OFF
  MOTOR_OFF --> SOFT_START: "E2E OK and dual-inverted enable valid"
  SOFT_START --> DRIVE_CLOSE: "Close direction and current settled"
  SOFT_START --> DRIVE_OPEN: "Open direction"
  DRIVE_CLOSE --> REVERSING: "ReverseCmd from PINCH"
  DRIVE_OPEN --> MOTOR_OFF: "Full open end-stop"
  DRIVE_CLOSE --> THERMAL_DERATE: "Junction above derate threshold"
  THERMAL_DERATE --> DRIVE_CLOSE: "Temperature recovered"
  DRIVE_CLOSE --> STALL_CUT: "Stall or comparator trip"
  REVERSING --> MOTOR_OFF: "Compliant reopen travel reached"
  STALL_CUT --> MOTOR_OFF: "Dem stored and ignition cycle or 0x14 clear"
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-003`, `REQ-SUNSH-EN-003`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `SunshadeCmd`, `ReverseCmd`, `VehicleState`, Hall pulses, end-stop switches, current shunt, die temperature, NVM Hall scale. |
| **Outputs** | `MotorPwm`, dual-inverted H-bridge enable, `SunshadeStatus`, `MotorCurrent` diagnostic value, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in local safety task; WCET <= 30 % of period *(illustrative)*; hardware comparator cut-off is independent of software [Ref 1, Ref 22]. |
| **Calibration** | Soft-start ramp, PWM duty limit, Hall pulses/mm, end-stop offsets, stall current/time window, derate start 110 °C / cut-off 125 °C *(illustrative)*; CRC-protected NVM per `VAR-*` [Ref 5, Ref 16]. |
| **Failure modes / DTC / UDS** | Motor open load `B2226-01` *(illustrative)*; short to ground `B2226-02` *(illustrative)*; stall / overcurrent `B2226-03` *(illustrative)*; thermal cut-back `B2226-04` *(illustrative)*; Hall no-progress `B2226-05` *(illustrative)*; read via `0x19`, clear via `0x14`, motor self-test via `0x31` [Ref 10, Ref 11]. |

---

### 5.2 `SWC-BD-SUNSH-PINCH` — Anti-Pinch Detection and Reversal Control

**Responsibility.** Detect obstacles before squeezing force exceeds 100 N in the 4–200 mm closing zone using pinch-strip, motor-current and Hall-velocity fusion; discriminate road bumps; command cut-off and compliant reversal per market coding [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. Interface: `PinchStripRaw`, `MotorCurrent`, `HallVelocity`, `SupplyVoltage`, `AmbientTemp` → `ReverseCmd`, `PinchEvent`, `PinchHealthy` [Ref 9, Ref 22].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  STRIP["Leading-edge pinch strip sensor"] --> COND["Strip conditioning and open short detect"]
  CUR["Motor current shunt"] --> NORM["Voltage and temperature normalisation"]
  HALL["Hall velocity and travel"] --> NORM
  VBAT["Supply voltage and ambient"] --> NORM
  CFG["NVM market reversal table and thresholds"] --> FUSE["Multi-sensor fusion and bump filter"]
  COND --> FUSE
  NORM --> FUSE
  ZONE["4 to 200 mm closing zone gate"] --> FUSE
  FUSE -->|"Pinch confirmed"| REV["ReverseCmd and hardware cut-off"]
  FUSE -->|"Strip or sensor fault"| INH["Inhibit one-touch auto-close"]
  REV --> DRIVE["SWC-BD-SUNSH-DRIVE"]
  INH --> COORD["SWC-BD-SUNSH-COORD"]
  FUSE --> DEM["Dem event and snapshot"]
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-002`, `REQ-SUNSH-SF-002`, `REQ-SUNSH-PT-001`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms pinch runnable"] --> HEALTH["Pinch strip and current sense healthy"]
  HEALTH -->|"No"| INHIB["Cut H-bridge, inhibit one-touch, Dem fault"]
  HEALTH -->|"Yes"| CLOSING["Closing motion active"]
  CLOSING -->|"No"| MONITOR["Monitor only, no reversal command"]
  CLOSING -->|"Yes"| ZONE["Travel inside 4 to 200 mm zone"]
  ZONE -->|"No"| STALLCHK["Stall and thermal check"]
  ZONE -->|"Yes"| FUSE["Strip delta and normalized current rise above floor"]
  FUSE -->|"No"| STALLCHK
  FUSE -->|"Yes"| BUMP["Bump-vs-pinch time arc and Hall deceleration check"]
  BUMP -->|"Bump signature"| MONITOR
  BUMP -->|"Pinch confirmed"| CUT["Hardware comparator cut-off and ReverseCmd"]
  CUT --> TRAVEL["Reopen to market-coded compliant travel"]
  STALLCHK --> MONITOR
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-002`, `REQ-SUNSH-EN-001`; 100 N and 4–200 mm normative [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5].

#### 5.2.3 Interaction sequence (pinch event and compliant reversal)

```mermaid
sequenceDiagram
  participant "Pinch Strip Current and Hall" as HW
  participant "SWC-BD-SUNSH-PINCH" as PINCH
  participant "SWC-BD-SUNSH-DRIVE" as DRIVE
  participant "Dem and Dcm" as DEM
  participant "Authorised Tester" as TST
  HW-->>PINCH: "Strip delta and current rise inside 4 to 200 mm"
  PINCH->>PINCH: "Normalise for 9 to 16 V and ambient temperature"
  PINCH->>HW: "Hardware comparator cut-off"
  PINCH->>DRIVE: "ReverseCmd target market-coded reopen travel"
  PINCH->>DEM: "Dem pinch event and snapshot"
  TST->>DEM: "0x19 ReadDTCInformation"
  DEM-->>TST: "Pinch event voltage temperature Hall position"
  DRIVE-->>PINCH: "Reopen travel achieved"
```

Traces: `REQ-SUNSH-DI-003`, `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-002`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "MONITOR_IDLE" as MONITOR_IDLE
  state "ZONE_ARMED" as ZONE_ARMED
  state "BUMP_EVALUATE" as BUMP_EVALUATE
  state "PINCH_CONFIRMED" as PINCH_CONFIRMED
  state "REVERSING" as REVERSING
  state "SENSOR_FAULT" as SENSOR_FAULT
  [*] --> MONITOR_IDLE
  MONITOR_IDLE --> ZONE_ARMED: "Closing motion inside 4 to 200 mm"
  ZONE_ARMED --> BUMP_EVALUATE: "Sensor delta above calibrated floor"
  BUMP_EVALUATE --> ZONE_ARMED: "Classified as road bump"
  BUMP_EVALUATE --> PINCH_CONFIRMED: "Pinch confirmed before 100 N"
  ZONE_ARMED --> SENSOR_FAULT: "Strip open short or sense saturation"
  PINCH_CONFIRMED --> REVERSING: "Cut-off and ReverseCmd issued"
  REVERSING --> MONITOR_IDLE: "Compliant reopen travel reached"
  SENSOR_FAULT --> MONITOR_IDLE: "Root cause cleared and 0x31 self-test"
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-003`, `REQ-SUNSH-SF-003`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `PinchStripRaw`, `MotorCurrent`, `HallVelocity`, `HallPosition`, `SupplyVoltage`, `AmbientTemp`, `MarketCoding`. |
| **Outputs** | `ReverseCmd`, hardware comparator enable, `PinchEvent`, `PinchHealthy`, `Dem` snapshots. |
| **Scheduling** | 5 ms cyclic runnable co-scheduled with `SWC-BD-SUNSH-DRIVE`; detection-to-cut-off ≤20 ms and reversal command ≤100 ms *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3. |
| **Calibration** | Current rise threshold, strip delta, bump time-arc window, temperature/ageing compensation, reversal travel ≥50 mm (UN R21/GB 11552) or ≥125 mm/initial position/200 mm rod clearance (FMVSS 118 S5.2) [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. |
| **Failure modes / DTC / UDS** | Pinch strip open `B2226-11` *(illustrative)*; strip short `B2226-12` *(illustrative)*; pinch detected `B2226-13` *(illustrative)*; bump misclassification / calibration CRC `B2226-14` *(illustrative)*; services `0x19`, `0x14`, `0x31` pinch self-test, `0x2E` gated threshold write [Ref 10, Ref 11]. |

---

### 5.3 `SWC-BD-SUNSH-COORD` — Roof/Shade/Tint Interlock and Power-Mode Arbitration

**Responsibility.** Validate external close/open commands, arbitrate roof panel (`ECU-BD-SRF`), shade and smart glass (`ECU-BD-SG`) conflicts, enforce cold-crank load shedding and crash closing inhibit [D4 derivation](../domains/04-body-comfort-lighting.md) §5.8. Interface: `SunshadeReq`, `VehicleState`, `ShedCommand`, `CrashUnlockReq`, `RoofPanelState`, `TintLevel` → `SunshadeCmd`, `SunshadeStatus`, `InterlockState`.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  SW["Roof switch and HPC-CENTRAL request"] --> VAL["Command validation and SecOC or E2E"]
  BCM["ECU-BD-BCM VehicleState ShedCommand and CrashUnlockReq"] --> VAL
  SRF["ECU-BD-SRF RoofPanelState"] --> ARB["Roof shade tint interlock arbiter"]
  SG["ECU-BD-SG TintLevel"] --> ARB
  E2E["RTE E2EXf status"] --> VAL
  VAL --> ARB
  ARB -->|"Interlocks clear"| PINCHH["PinchHealthy gate"]
  PINCHH -->|"Healthy"| AUTO["One-touch or manual close enable"]
  PINCHH -->|"Fault"| MAN["Manual close only, one-touch inhibited"]
  AUTO --> DRIVE["SWC-BD-SUNSH-DRIVE"]
  MAN --> DRIVE
  ARB --> DEM["Dem interlock and timeout reporting"]
```

Traces: `REQ-SUNSH-FN-003`, `REQ-SUNSH-IF-003`, `REQ-SUNSH-PT-003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms coord runnable"] --> AUTH["Command E2E and SecOC OK"]
  AUTH -->|"No"| DENY["Ignore command, hold stopped, Dem comm fault"]
  AUTH -->|"Yes"| CRASH["CrashUnlockReq valid"]
  CRASH -->|"Yes"| INHIB["Inhibit all closing, open shade if safe"]
  CRASH -->|"No"| POWER["VehicleState RUN or ACCESS and no shed"]
  POWER -->|"No"| DENY
  POWER -->|"Yes"| ROOF["RoofPanelState idle and tint not ramping"]
  ROOF -->|"No"| DEFER["Defer shade motion and report InterlockState"]
  ROOF -->|"Yes"| HEALTH["PinchHealthy true"]
  HEALTH -->|"No"| MANUAL["One-touch inhibited, manual close permitted"]
  HEALTH -->|"Yes"| ISSUE["Issue SunshadeCmd with dual-inverted enable"]
```

Traces: `REQ-SUNSH-FN-003`, `REQ-SUNSH-SF-003`, `REQ-SUNSH-IF-003`; manual-close policy *(illustrative)*.

#### 5.3.3 Interaction sequence (shed, crash and roof interlock)

```mermaid
sequenceDiagram
  participant "HPC-CENTRAL" as HPC
  participant "ECU-BD-BCM" as BCM
  participant "ECU-BD-SRF" as SRF
  participant "SWC-BD-SUNSH-COORD" as COORD
  participant "SWC-BD-SUNSH-DRIVE" as DRIVE
  participant "Dem" as DEM
  HPC->>COORD: "SunshadeReq close over SOME/IP with sequence counter"
  SRF->>COORD: "RoofPanelState tilting"
  COORD->>DRIVE: "Close deferred, InterlockState roof active"
  BCM->>COORD: "ShedCommand cold crank"
  COORD->>DRIVE: "Comfort shade shed, H-bridge off"
  BCM->>COORD: "CrashUnlockReq with E2E"
  COORD->>DEM: "Dem crash closing inhibit event"
  COORD-->>DRIVE: "All closing motion inhibited"
```

Traces: `REQ-SUNSH-PT-003`, `REQ-SUNSH-IF-003`, `REQ-SUNSH-FN-003`.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "COORD_INIT" as COORD_INIT
  state "IDLE" as IDLE
  state "ARBITRATING" as ARBITRATING
  state "MOTION_ENABLED" as MOTION_ENABLED
  state "INTERLOCK_DEFER" as INTERLOCK_DEFER
  state "SHED_OR_CRASH_INHIBIT" as SHED_OR_CRASH_INHIBIT
  [*] --> COORD_INIT
  COORD_INIT --> IDLE: "Variant coding and NVM CRC valid"
  COORD_INIT --> SHED_OR_CRASH_INHIBIT: "Coding invalid, safe-off"
  IDLE --> ARBITRATING: "Authorised SunshadeReq received"
  ARBITRATING --> MOTION_ENABLED: "Power mode roof tint and pinch gates clear"
  ARBITRATING --> INTERLOCK_DEFER: "Roof or tint conflict"
  ARBITRATING --> SHED_OR_CRASH_INHIBIT: "ShedCommand or CrashUnlockReq"
  MOTION_ENABLED --> IDLE: "Command complete or timeout"
  INTERLOCK_DEFER --> IDLE: "Interlock cleared and request re-issued"
  SHED_OR_CRASH_INHIBIT --> IDLE: "Power restored and no crash active"
```

Traces: `REQ-SUNSH-FN-003`, `REQ-SUNSH-CF-001`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `SunshadeReq`, `VehicleState`, `ShedCommand`, `CrashUnlockReq`, `RoofPanelState`, `TintLevel`, `PinchHealthy`, `SunshadeStatus`. |
| **Outputs** | `SunshadeCmd`, `InterlockState`, `Dem` events, wake/sleep reason counters. |
| **Scheduling** | 10 ms cyclic runnable in `ZCU-FL`; SOME/IP 300 ms timeout *(illustrative)* holds safe-off; local 5 ms drive/pinch tasks remain independent of Ethernet [Ref 1, Ref 3]. |
| **Calibration** | Interlock conflict table, shed priority (comfort shade before exterior lighting and emergency unlock), wake/sleep delays 2–5 s *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3. |
| **Failure modes / DTC / UDS** | SOME/IP power-mode timeout `U0140` *(illustrative)*; SecOC/E2E failure `U0100` *(illustrative)*; interlock timeout `B2226-21` *(illustrative)*; read via `0x19`, clear via `0x14`, status via `0x22` DID [Ref 10, Ref 11]. |

---

### 5.4 `SWC-BD-DIAG` — Diagnostics, Anti-Pinch Calibration and Variant Gateway

**Responsibility.** Expose UDS services on the `ZCU-FL` diagnostic path, gateway UDSonLIN to the roof motor node, manage DTC snapshots and authenticated anti-pinch calibration/variant coding [Ref 10, Ref 11, Ref 18].

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  TST["Authorised tester DoIP and CAN FD"] --> DCM["Dcm UDS L5 to L7"]
  DCM --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> GW["LIN UDSonLIN gateway 0x3C and 0x3D"]
  GW --> NODE["Roof motor LIN responder"]
  DCM --> CAL["Anti-pinch calibration and variant manager"]
  NVM["NvM CRC double buffer"] --> CAL
  CAL --> PINCH["SWC-BD-SUNSH-PINCH thresholds"]
  CAL --> DRIVE["SWC-BD-SUNSH-DRIVE Hall map"]
  DEM["Dem events and snapshots"] --> DCM
  PINCH --> DEM
  DRIVE --> DEM
  COORD["SWC-BD-SUNSH-COORD"] --> DEM
```

Traces: `REQ-SUNSH-DI-001`, `REQ-SUNSH-DI-002`, `REQ-SUNSH-CF-001`, `REQ-SUNSH-SE-002`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["Diagnostic request received"] --> SESS["Diagnostic session active and S3Server OK"]
  SESS -->|"No"| IGNORE["Ignore and hold safe coding"]
  SESS -->|"Yes"| PROT["Protected service 0x2E or 0x31 or 0x10 extended"]
  PROT -->|"No"| READ["Serve 0x22 0x19 0x14 within configured gates"]
  PROT -->|"Yes"| GATE["0x27 SecurityAccess or 0x29 Authentication passed"]
  GATE -->|"No"| NRC["NRC 0x33 or 0x34 and security event"]
  GATE -->|"Yes"| LIMIT["Threshold inside 100 N and reversal envelope"]
  LIMIT -->|"No"| REJECT["Reject write, keep last valid NVM dataset"]
  LIMIT -->|"Yes"| CRC["Calibration CRC and range check"]
  CRC -->|"No"| REJECT
  CRC -->|"Yes"| COMMIT["Double-buffer commit and Dem clear if requested"]
  READ --> END["Response to tester"]
  REJECT --> END
  NRC --> END
  COMMIT --> END
```

Traces: `REQ-SUNSH-SE-002`, `REQ-SUNSH-DI-001`, `REQ-SUNSH-CF-001`; limit check enforces [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5].

#### 5.4.3 Interaction sequence (gated anti-pinch calibration and EOL witness)

```mermaid
sequenceDiagram
  participant "Authorised Tester" as TST
  participant "SWC-BD-DIAG" as DIAG
  participant "Dcm and Dem" as DCM
  participant "NvM" as NVM
  participant "SWC-BD-SUNSH-PINCH" as PINCH
  TST->>DCM: "UDS 0x29 Authentication or 0x27 SecurityAccess"
  DCM-->>TST: "Authentication granted"
  TST->>DIAG: "0x2E write anti-pinch threshold and reversal travel"
  DIAG->>DIAG: "Enforce 100 N 4 to 200 mm envelope and CRC"
  DIAG->>NVM: "Double-buffer write with CRC"
  DIAG->>PINCH: "Activate validated calibration"
  TST->>DIAG: "0x31 RoutineControl pinch self-test and rod witness"
  DIAG-->>TST: "Routine result with measured reversal travel"
  TST->>DCM: "0x19 ReadDTCInformation"
  DCM-->>TST: "DTC and snapshot voltage temperature Hall position"
```

Traces: `REQ-SUNSH-DI-001`, `REQ-SUNSH-DI-003`, `REQ-SUNSH-SE-002`.

#### 5.4.4 State machine

```mermaid
stateDiagram-v2
  state "DIAG_DEFAULT" as DIAG_DEFAULT
  state "EXTENDED_SESSION" as EXTENDED_SESSION
  state "AUTH_PENDING" as AUTH_PENDING
  state "CAL_WRITE" as CAL_WRITE
  state "LIN_GATEWAY" as LIN_GATEWAY
  state "SAFE_CODING" as SAFE_CODING
  [*] --> DIAG_DEFAULT
  DIAG_DEFAULT --> EXTENDED_SESSION: "0x10 extendedDiagnosticSession"
  EXTENDED_SESSION --> AUTH_PENDING: "Protected service requested"
  AUTH_PENDING --> CAL_WRITE: "0x27 or 0x29 passed"
  AUTH_PENDING --> DIAG_DEFAULT: "Auth failed and NRC sent"
  CAL_WRITE --> DIAG_DEFAULT: "Envelope CRC OK and double-buffer committed"
  CAL_WRITE --> SAFE_CODING: "Envelope or CRC invalid, keep last valid dataset"
  SAFE_CODING --> DIAG_DEFAULT: "0x14 clear or 0x31 restore calibration"
  EXTENDED_SESSION --> LIN_GATEWAY: "UDSonLIN target NAD"
  LIN_GATEWAY --> DIAG_DEFAULT: "0x3C and 0x3D exchange complete"
```

Traces: `REQ-SUNSH-DI-002`, `REQ-SUNSH-CF-001`, `REQ-SUNSH-SE-002`.

#### 5.4.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Dcm indications, `Dem` event status, `NvM` read/write results, `FiM` inhibition state, `E2EXf`/`SecOC` counters. |
| **Outputs** | UDS responses, UDSonLIN `0x3C`/`0x3D` frames, anti-pinch calibration datasets, variant coding, `Dem` snapshots. |
| **Scheduling** | Event-triggered on diagnostic receive + 10 ms gateway poll; Dcm handles OSI layers 5–7 with PduR handling network transport [Ref 10, Ref 11]. |
| **Calibration** | P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative)*, NAD/LDF from D4 topology, CRC-protected calibration sets *(assumption)* [Ref 12, Ref 13]. |
| **Failure modes / DTC / UDS** | NVM CRC invalid `B2226-14` *(illustrative)*; LIN schedule starvation `B2226-22` *(illustrative)*; unauthorised write attempt `B2226-23` *(illustrative)*; services `0x22`, `0x2E`, `0x31`, `0x19`, `0x14`, `0x27`, `0x29` [Ref 10, Ref 11, Ref 18]. |

---

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init, no dynamic allocation */
#define SUNSH_ENABLE_OK        UINT16_C(0xA55Cu)
#define SUNSH_ENABLE_INVERSE   UINT16_C(0x5AA3u)
#define SUNSH_ZONE_MIN_MM      UINT16_C(4u)     /* normative 4 to 200 mm [Ref 1..5] */
#define SUNSH_ZONE_MAX_MM      UINT16_C(200u)
#define SUNSH_PINCH_FORCE_MAX_N UINT16_C(100u)  /* normative squeeze limit [Ref 1..5] */

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint16_t position_mm;
    uint8_t  strip_ok;
    uint8_t  current_ok;
    uint8_t  hall_ok;
    uint8_t  e2e_ok;
    uint8_t  bump_rejected;
    uint32_t estimated_force_n;
} Sunsh_AntiPinchWordType;

static Sunsh_AntiPinchWordType g_sunsh_pinch = {
    SUNSH_ENABLE_OK, SUNSH_ENABLE_INVERSE, 0u,
    0u, 0u, 0u, 0u, 0u, 0u
};

uint8_t Sunsh_IsCloseAllowed(const Sunsh_AntiPinchWordType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == SUNSH_ENABLE_OK) &&
        (p->inverse == SUNSH_ENABLE_INVERSE) &&
        (p->strip_ok == 1u) && (p->current_ok == 1u) &&
        (p->hall_ok == 1u) && (p->e2e_ok == 1u) &&
        (p->estimated_force_n < SUNSH_PINCH_FORCE_MAX_N)) {
        if ((p->position_mm < SUNSH_ZONE_MIN_MM) ||
            (p->position_mm > SUNSH_ZONE_MAX_MM) ||
            (p->bump_rejected == 0u)) {
            ret = 1u;
        }
        /* Inside the 4 to 200 mm zone with a non-bump force rise:
           issue hardware comparator cut-off and ReverseCmd. */
    }
    /* On any sensor E2E or plausibility failure: H-bridge safe-off,
       call Dem_SetEventStatus and inhibit one-touch auto-close. */
    return ret;
}
```

Traces: `REQ-SUNSH-SF-002`, `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-003`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Obstacle pinch in 4–200 mm zone | Pinch strip, current rise, Hall deceleration | Hardware comparator cut-off and reverse ≥50 mm / ≥125 mm / initial position / 200 mm rod clearance | `B2226-13` | `0x19`, `0x14`, `0x31` witness | `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-002` |
| Pinch strip open / short | Strip continuity and off-state monitor | One-touch auto-close inhibited, H-bridge safe-off on fault | `B2226-11`, `B2226-12` | `0x19`, `0x31` self-test | `REQ-SUNSH-FN-003` |
| Motor open / short / stall / thermal | Current sense, comparator, die temperature | PWM derate then hardware cut-off | `B2226-01`..`04` | `0x19`, `0x22` temperature DID | `REQ-SUNSH-EN-003` |
| Hall no-progress / end-stop invalid | Hall pulse vs PWM duty plausibility | Stop motion, end-stop relearn required | `B2226-05` | `0x31` end-stop learn | `REQ-SUNSH-FN-003` |
| SecOC replay / MAC mismatch / E2E failure | Freshness counter + MAC at PduR, E2EXf status at RTE | Reject PDU, hold stopped | `U0100`, `B2226-23` | `0x19`, `0x27`/`0x29` gate | `REQ-SUNSH-SE-001` |
| SOME/IP or LIN timeout / watchdog reset | Sequence counter, SD TTL, SBC watchdog | Hold stopped/open, comfort shed | `U0140`, `B2226-22` | `0x19`, `0x22` | `REQ-SUNSH-IF-003` |
| Anti-pinch or variant NVM CRC invalid | Double-buffered NVM CRC at init and on write | Safe coding, H-bridge off, no auto-close | `B2226-14` | `0x31` restore, `0x2E` gated write | `REQ-SUNSH-CF-001`, `REQ-SUNSH-SE-002` |

---

## Reality Cross-Check

- **Logical function vs metal box.** `ECU-BD-SUNSH` is one canonical ID in the 153-entry catalogue, but production roof mechatronics keeps the H-bridge, Hall, current sense and pinch strip inside a local roof motor node or adjacent `ZCU-FL` power stage; `ZCU-FL` owns command arbitration and LIN/UDS gateway [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 and G-02, G-11. High-current roof power cannot be host-swapped to a peer ZCU at runtime without duplicated power stages.
- **FMVSS 118 / UN R21 / GB 11552 applicability nuance.** FMVSS No. 118 (49 CFR 571.118 S5.1) legally addresses power-operated *windows, partitions, and roof panels*; UN R21 para 5.8.3.1.1 names the sliding roof leading edge and tilting roof trailing edge; a fabric-only sunshade may be outside the strict statutory text, so this dossier applies the 100 N / 4–200 mm anti-pinch envelope as an OEM design target and market-configured requirement, anchored normatively in QC/T 1210-2024 para 4.2.2 for sunroof anti-pinch and in UN R21 / GB 11552 / FMVSS 118 where the shade is part of a power-operated roof panel [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. NHTSA's interpretation that FMVSS 118 does **not** apply to power-operated liftgates is relevant to sibling `ECU-BD-PTG`, not to the shade/roof loop [Ref 24].
- **Normative vs illustrative numbers.** 100 N squeeze limit, 4–200 mm opening zone, reversal options (≥50 mm / initial position / ≥125 mm / 200 mm rod clearance), FMVSS 118 S8.1 rod stiffness (≥65 N/mm for ≤25 mm, ≥20 N/mm for >25 mm), UN R21 / GB 11552 test rod 10 ± 0.5 N/mm, QC/T 1210-2024 9–16 V and −30 °C to +80 °C, and LIN 250 µs–5 ms wake pulse / ≤20 kbit/s / 8 data bytes are normative [Ref 1..5, Ref 12, Ref 13]. Cut-off ≤20 ms, reversal command ≤100 ms, 5 ms/10 ms task periods, 110 °C/125 °C thermal thresholds, 20–100 ms LIN slots, 150 ms LIN timeout and all `B2226-*` DTC hex codes are *(illustrative)* / *(assumption)* pending bench traces. Parked-current <100 µA per 12 V ECU is a *sourced OEM target*, not a regulation [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3.
- **ASIL honesty (G-03).** Catalogue lists `QM` *(ASIL-B if trap hazard)*; published power-window HARA literature yields **ASIL A** for "avoid unintended closing" [Ref 14], and UN R21 / FMVSS 118 are performance regulations rather than ASIL assignments. OEM HARA must fix the ASIL and FTTI from measured 100 N / 4–200 mm traces, and ISO 26262-9:2018 Clause 5.4.9 / Table 1 freedom-from-interference must be demonstrated between ASIL reversal runnables and QM comfort runnables [Ref 22].
- **UDS service-number and AUTOSAR mechanism precision.** `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 11]; `0x3C`/`0x3D` diagnostic LIN frames always use classic checksum while LIN 2.x signal frames use enhanced checksum [Ref 12, Ref 13]; RTE-invoked E2EXf requires the receiving SWC to evaluate the check return code [Ref 9], and SecOC integrates at PduR with CSM and a Freshness Manager [Ref 10]. ISO 16750-2 excludes EMC [Ref 15], so CISPR 25 / ISO 11452 / UN R10 are separate qualifications.
- **ISO 21448:2022 SOTIF for sunshade sensor inference.** Unintended closing or missed reversal from road-bump misclassification, glass-film fouling or pinch-strip blind spots is an intended-functionality hazard without an E/E fault; complement ISO 26262 with ISO 21448:2022 trigger-condition and scenario-based verification ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26), while UN R21 / FMVSS 118 / GB 11552 / QC/T 1210-2024 force and reversal limits remain performance acceptance criteria, not ASIL assignments.
- **Open calibration ledger.** Complete OEM HARA/ASIL and FTTI; calibrate current/Hall/pinch-strip thresholds and temperature/ageing compensation over 9–16 V and −30 °C to +80 °C; run 10 ± 0.5 N/mm and FMVSS 118 S8.1 rod tests for force and reversal travel; confirm manual-close vs full-inhibit limp policy under strip fault; allocate µA-class parked current and resolve the mA-class 01c ZCU conflict (G-01); fix LIN NAD/LDF and UDSonLIN routing hierarchy (G-10); prove safe state under ZCU reset, eFuse trip and Ethernet loss (G-11); set production DID/RID/DTC numbers and `0x29` authentication levels.

---

## References

1. UNECE / EUR-Lex. [UN Regulation No. 21, para 5.8.3 auto-reversing devices](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) — reversal before 100 N in the 200 mm to 4 mm opening, ≥50 mm more open / initial position / 200 mm rod clearance, test rod 10 ± 0.5 N/mm (accessed 2026-12-26).
2. GB 11552-2009. [Interior fittings — electric window, sliding roof and tilting roof anti-pinch requirements](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) — para 4.8.3.1 (accessed 2026-12-26).
3. NHTSA / Cornell LII. [49 CFR 571.118 — FMVSS No. 118, power-operated window, partition, and roof panel systems](https://www.law.cornell.edu/cfr/text/49/571.118) — S5.1 (stop and reverse before 100 N on semi-rigid rod or before contacting test rod), S5.2 (initial position, ≥125 mm more open or 200 mm rod clearance), S8.1 (rods 4–200 mm; ≥65 N/mm for ≤25 mm, ≥20 N/mm for >25 mm) (accessed 2026-12-26).
4. UNECE / EUR-Lex. [UN R21 consolidated text mirror](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) (accessed 2026-12-26).
5. QC/T 1210-2024. [Automotive power-operated door, window, sunroof and tailgate technical requirements](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) — paras 4.1 (9–16 V, −30 °C to 80 °C), 4.2.2 (sunroof ≤100 N in 4–200 mm, bump-vs-pinch discrimination) (accessed 2026-12-26).
6. Microchip. [AVR480 anti-pinch application note](https://ww1.microchip.com/downloads/en/Appnotes/doc7559.pdf) (accessed 2026-12-26).
7. AUTOSAR. [AUTOSAR CP R26-11 release](https://www.autosar.org/standards/classic-platform/r26-11/) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
8. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
9. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) — RTE-invoked E2E Transformer treats the communication stack as a QM black channel (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) and [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
11. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) (`0x27` SecurityAccess vs `0x29` Authentication), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [ISO 13400 — DoIP](https://www.iso.org/standard/78177.html) (accessed 2026-12-26).
12. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN 2.2A mirror](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) (accessed 2026-12-26).
13. ISO / TI. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html), [TI LIN protocol SLLA383](https://www.ti.com/lit/pdf/slla383) and [UDSonLIN diagnostic transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
14. IJSART. [ISO 26262 power-window HARA case study](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) — ASIL A for "avoid unintended closing", CRC + counter on CAN requests giving 99 % diagnostic coverage (accessed 2026-12-26).
15. ISO. [ISO 16750-2:2023 — Electrical loads](https://www.iso.org/standard/76119.html) and [public preview of ISO 16750-2:2023 clauses 4.2–4.7](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) (accessed 2026-12-26).
16. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I (12 V), E-01..E-23](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
17. TI. [Low quiescent-current automotive design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [low-IQ LDO portfolio SPRT821A](https://www.ti.com/lit/po/sprt821a/sprt821a.pdf) and [PAAT smart eFuse switch SLVAFN1](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571) (accessed 2026-12-26).
18. ISO/SAE / UNECE. [ISO/SAE 21434:2021 — Cybersecurity engineering](https://www.iso.org/standard/70918.html), [UN R155](https://unece.org/sites/default/files/2023-04/R155r1e.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
19. NHTSA. [NHTSA interpretation on power liftgates and FMVSS No. 118](https://www.nhtsa.gov/interpretations/powerliftgate) (accessed 2026-12-26).
20. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1)](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — Product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
21. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
22. UNECE. [UN R156 01 series — Software updates and software update management systems (in force 2026-06-04)](https://unece.org/sites/default/files/2024-06/R156r1e.pdf) (accessed 2026-12-26).
23. TI / Infineon. [TI host reverse wakeup nano-IQ note SSZT218](https://www.ti.com/lit/ta/sszt218/sszt218.pdf) and [Infineon PROFET Wire Guard 12 V automotive eFuse](https://www.infineon.com/products/power/efuses/automotive/profet-wire-guard-12v-automotive) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [Body window-control function baseline](../../02-domains/body/03-functions/window-control.md) · [BCM sibling dossier](./ecu-bd-bcm.md) · [Kick sibling dossier](./ecu-bd-kick.md).

