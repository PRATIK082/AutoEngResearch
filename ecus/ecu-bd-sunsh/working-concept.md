# ECU-BD-SUNSH Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sunsh.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sunsh.md).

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
