# ECU-BD-DOOR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-door.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-door.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-DOOR` is an **aggregate logical function**, not a single metal box: it resolves into four physical door control units (`ECU-BD-DCM-FL`, `-FR`, `-RL`, `-RR`) with local H-bridges, latch/cinch drivers and anti-pinch loops, coordinated by `ZCU-FL/FR/RL/RR` over CAN FD and by production front-drives-rear LIN topologies [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 (gap G-02). It owns central-lock/ajar policy, child-lock and crash-unlock distribution, window anti-pinch supervision, and hierarchical UDSonLIN gateway routing.

1. **Boot, normalisation and state reconstruction.** HSM-verified A/B slot selection boots AUTOSAR CP; window position is normalised by top/bottom soft-stop learn, and confirmed lock/child-lock states are reconstructed from CRC-checked double-buffered NVM; invalid NVM defaults to `AJAR_UNKNOWN`, child lock engaged-protective and one-touch-up inhibited *(assumption)*.
2. **Authority and validation.** CAN FD lock, global-close and crash-unlock I-PDUs are checked by SecOC (MAC + freshness via PduR/CSM) and E2EXf (CRC/counter/Data-ID via RTE); comfort authentication never blocks independently E2E-monitored `CrashUnlockReq` from `ECU-CH-SRS` [Ref 5, Ref 6].
3. **Lock and ajar veto policy.** `SWC-DOOR-POLICY` suppresses walk-away locking whenever any latch reports `AJAR` or `AJAR_UNKNOWN`, or an authorised credential is in the cabin; latch switch contradictions are held at "not fully latched" and reported via CAN FD *(trace: `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-015`)*.
4. **Crash unlock dominance.** On E2E-valid crash signal, unlock every door not child-locked within the calibrated FTTI *(illustrative 500 ms)*, inhibit all closing motion and keep the request latched until confirmation or timeout *(trace: `REQ-BODY-DOOR-028`)*.
5. **Local anti-pinch loop.** `SWC-DOOR-ANTIPINCH` monitors motor current, Hall position and pinch strip inside the ZCU/DCU I/O island; reversal command is issued within ≤100 ms *(assumption)* before squeeze force exceeds 100 N in the 4–200 mm opening zone [Ref 2, Ref 3, Ref 4].
6. **Soft-stop and seal-zone inhibition.** Anti-pinch is armed from 4 mm to 200 mm opening; the final 4 mm below the top seal is excluded from reversal with a learned soft stop [Ref 2, Ref 4].
7. **Hierarchical diagnostic gateway.** `SWC-DOOR-GW-DIAG` routes DoIP/CAN FD UDS to door DCUs and, where a front DCU commands rear/smart-window LIN nodes, acts as diagnostic application gateway to leaf NADs rather than assuming direct ZCU-to-leaf addressing [Ref 7] (gap G-10).
8. **Sleep, wake and update lifecycle.** Latch/handle wake qualifies in the SBC; LIN go-to-sleep (`0x3C`, first byte `0x00`) and µA-class sleep budgets apply [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. A/B OTA updates preserve lock state and RXSWIN compatibility per UN R156 01 series [Ref 10].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-DOOR` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / local safety island.** Anti-pinch detection-to-reversal ≤100 ms *(assumption)* closes inside the DCU/ZCU I/O island, with H-bridge cut-off ≤20 ms *(assumption)*; no separate ASIL-D ECU is created, but the pinch loop must not depend on `HPC-CENTRAL` [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Four corner DCUs / smart edge nodes own H-bridges, latch/cinch motors and switch matrices; ZCUs provide regional CAN FD and power distribution [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Walk-away policy and digital-key authentication remain with `ECU-BD-PEPS` / `HPC-CENTRAL`; door function executes authenticated commands and holds last safe state on timeout. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** A peer ZCU can take over door policy logic; **I/O failover requires duplicated H-bridges** and is therefore excluded unless a redundant power stage exists [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Production reality / migration exception.** Persistent 2-DCU or 4-DCU supplier binaries and front-drives-rear LIN clusters remain in production; new logic integrates at the ZCU boundary *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL/FR/RL/RR` coordinators plus four physical DCU edge nodes; front DCU may act as LIN commander toward rear DCUs and smart window-lift edge nodes *(catalogue + G-02)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)*; DCU edge silicon integrates CAN FD + LIN transceivers and H-bridges *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 6]: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm` and `Dem`, `NvM`, `WdgM`, `FiM` → MCAL (`Mcu`, `Pwm`, `Adc`, `Dio`, `Gpt`, `Can`, `Lin`). |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian payloads unless a service contract states otherwise), LIN 2.2A / ISO 17987 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes, PID parity, enhanced checksum for 2.x signal frames and classic checksum for `0x3C`/`0x3D` diagnostic frames [Ref 5, Ref 7]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump class A or B per vehicle architecture [Ref 11]; QC/T 1210-2024 anti-pinch operating range 9–16 V and −30 °C to +80 °C [Ref 4]. |
| **Quiescent current** | Sourced target <100 µA per 12 V always-on ECU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable supply [Ref 12]; latch bounce must not wake the network *(trace: `REQ-BODY-DOOR-037`)*. |
| **Thermal / EMC** | Motor H-bridge I2t thermal model with shutdown and cooldown *(150 °C illustrative)*; ISO 16750-2 excludes EMC, so CISPR 25, ISO 11452 and UN R10 apply separately [Ref 11]. |
| **Safety / security** | Published HARA ASIL A for unintended window closing [Ref 9]; catalogue ASIL-B *(illustrative pending OEM HARA)*; ISO 21448:2022 SOTIF for bump-vs-pinch discrimination; ISO/SAE 21434 TARA for lock command SecOC and `0x27`/`0x29` diagnostic gates [Ref 7, Ref 9]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-DOOR` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | 2 front DCUs; no rear power windows; simplified global-close and child-lock | `SWC-DOOR-ANTIPINCH` instantiates 2 channels; `SWC-DOOR-GW-DIAG` uses 2-NAD table |
| `VAR-PSUV-001` (premium SUV) | 4 DCUs, front-drives-rear LIN, soft-close cinch, mirror and rear child-lock | Full 4-channel anti-pinch and hierarchical ZCU↔DCU↔smart-window diagnostic routing |
| `VAR-CVAN-001` (commercial van) | 24 V code E, reinforced latch/cinch duty, no rear passenger windows, cargo access | 24 V H-bridge qualification; shed order preserves lock state and mechanical release |

### 1.5 Diagram — four-corner zonal and persistent DCU topology

```mermaid
flowchart TD
  BCM["ECU-BD-BCM lock and crash policy"] -->|"CAN FD SecOC and E2E"| ZFL["ZCU-FL door policy"]
  BCM --> ZFR["ZCU-FR door policy"]
  BCM --> ZRL["ZCU-RL door policy"]
  BCM --> ZRR["ZCU-RR door policy"]
  SRS["ECU-CH-SRS CrashUnlockReq"] -->|"Independent E2E top priority"| ZFL
  SRS --> ZFR
  ZFL -->|"CAN FD or LIN 2.2A commander"| DCUFL["ECU-BD-DCM-FL edge DCU"]
  ZFR --> DCUFR["ECU-BD-DCM-FR edge DCU"]
  ZRL --> DCURL["ECU-BD-DCM-RL edge DCU"]
  ZRR --> DCURR["ECU-BD-DCM-RR edge DCU"]
  DCUFL -->|"Front drives rear LIN master"| DCURL
  DCUFR -->|"Front drives rear LIN master"| DCURR
  DCUFL --> WINFL["Smart window lift edge node FL"]
  DCURL --> WINRL["Smart window lift edge node RL"]
  DCUFL --> POL["SWC-DOOR-POLICY"]
  POL --> AP["SWC-DOOR-ANTIPINCH"]
  AP --> HB["Local H-bridge current Hall and pinch strip"]
  HB --> MOT["Window latch and cinch motors"]
  DCUFL --> GW["SWC-DOOR-GW-DIAG"]
  GW --> DEM["Dcm and Dem with hierarchical NAD map"]
  TEST["Authorised tester via DoIP"] --> DEM
```

Traces: `REQ-BODY-DOOR-001`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-028`, `REQ-BD-DI-002`.

### 1.6 Diagram — anti-pinch safety loop and power/signal path

```mermaid
flowchart LR
  CMD["WindowCmd and switch matrix"] --> VAL["E2EXf check and position validity"]
  VAL --> ARM["Anti-pinch arm gate 4 to 200 mm"]
  ARM --> DRV["H-bridge PWM and direction"]
  DRV --> MOT["Window motor and linkage"]
  MOT --> SENS["Hall position and shunt current"]
  MOT --> STRIP["Optional pinch strip"]
  SENS --> EST["Force estimation and bump discrimination"]
  STRIP --> EST
  EST --> CMP["Force above 100 N or current slope limit"]
  CMP -->|"Yes"| REV["Reverse command within 100 ms assumption"]
  CMP -->|"No"| SOFT["Top soft-stop at learned 4 mm seal zone"]
  REV --> DRV
  SOFT --> DRV
  EST --> FAULT["Hall stall overcurrent and thermal detector"]
  FAULT --> CUT["Hardware H-bridge cut-off and Dem event"]
  CUT --> DRV
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-006`, `REQ-BODY-WIN-007`; 100 N / 4–200 mm normative [Ref 2, Ref 3, Ref 4], 100 ms *(assumption)*.

---
