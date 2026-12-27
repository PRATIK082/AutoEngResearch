# ECU-BD-DCM-FL Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-fl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fl.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-DCM-FL` is the **front-left door edge control unit** in the production door-electronics topology: a persistent metal DCU (or smart edge node integrated with `ZCU-FL`) that owns local latch/cinch, lock actuator, window-lift H-bridge with anti-pinch, mirror fold/heat/dim, local switch matrix, and LIN commander duties toward selected rear DCUs or smart window/latch edge nodes [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 (gap G-02). `ECU-BD-DOOR` owns vehicle-level aggregate policy; this dossier owns the front-left physical control loop and its local gateway responsibilities [D4 derivation](../domains/04-body-comfort-lighting.md) §6.

1. **Boot, normalisation and state reconstruction.** HSM-verified A/B slot boots AUTOSAR CP; window position is normalised via top/bottom soft-stop learn, and confirmed lock/child-lock states are reconstructed from CRC-checked double-buffered NVM; invalid NVM defaults to `AJAR_UNKNOWN`, one-touch-up and global close inhibited, mechanical release preserved *(assumption)*.
2. **Wake qualification.** Handle switch, local window/lock switch, LIN wake pulse (250 µs–5 ms, normative [Ref 5]) or CAN FD partial-networking wake qualifies in the SBC; latch bounce does not wake the network (80 ms qualification with plausibility, *illustrative*) [Ref 3].
3. **Authority and message validation.** CAN FD `DDM_LockCmd`, `WinCmd` and `CrashUnlockReq` from `ZCU-FL`/`ECU-BD-BCM` are checked by SecOC (MAC + freshness via PduR/CSM) and E2EXf (CRC/counter/Data-ID via RTE); independently E2E-monitored crash unlock bypasses comfort authentication [Ref 6, Ref 3].
4. **Latch, lock and cinch execution.** `SWC-DCMFL-LATCH` debounces half-latch/full-latch/ratchet/child-lock switches, executes lock/unlock and soft-close cinch with stall and timeout cut-off *(1.5 s illustrative)*, and reports confirmed per-door status [Ref 3].
5. **Local window anti-pinch loop.** `SWC-DCMFL-WIN` closes the ≤100 N / 4–200 mm reversal loop inside the DCU I/O island using Hall position, shunt current and optional pinch strip; reversal command ≤100 ms and H-bridge cut-off ≤20 ms *(assumptions)* [Ref 2, Ref 4, Ref 9].
6. **Front-drives-rear LIN commander.** Where fitted, this DCU acts as LIN master toward `ECU-BD-DCM-RL` or a smart window-lift edge node, running its own schedule table and reporting aggregated status to `ZCU-FL` over CAN FD [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-02/G-10.
7. **Mirror and local switch control.** `SWC-DCMFL-MIR` drives fold, heating and electrochromic dimming with obstruction/thermal protection; local door switches are acquired with debounce and prioritised against remote commands.
8. **Hierarchical UDSonLIN gateway and updates.** `SWC-DCMFL-DIAG` terminates ZCU-routed UDS requests and gateways `0x3C`/`0x3D` segments to leaf NADs behind this DCU, with `0x27`/`0x29` authentication for motion; A/B updates preserve park/lock state and RXSWIN compatibility per UN R156 01 series [Ref 7, Ref 10].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-DCM-FL` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Active local safety island.** Anti-pinch reversal ≤100 ms *(assumption)* and H-bridge cut-off ≤20 ms *(assumption)* run locally at the front-left door; no `HPC-CENTRAL` or `ZCU-FL` round trip is on the pinch path [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary physical placement.** High-current latch, lock, window and mirror H-bridges terminate inside the front-left door; production door-zone ICs integrate CAN FD + LIN transceivers and H-bridges [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Vehicle walk-away policy and theming remain on `ECU-BD-BCM` / `HPC-CENTRAL`; this DCU executes authenticated local commands. |
| **G4** | Redundancy, portability, failover across hardware | **No runtime I/O failover.** Adjacent ZCU cannot host-swap the door H-bridges without duplicated power stages; mechanical release and local anti-pinch are the safety fallback [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Production reality / migration exception.** Persistent DCU hardware and supplier-owned motor-control binaries remain valid; new policy integrates at the CAN FD boundary *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | Front-left door physical DCU / smart edge node attached to `ZCU-FL` over CAN FD; LIN commander toward selected rear or smart-window leaf nodes *(catalogue + G-02/G-10)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair, SBC watchdog and integrated door-zone H-bridge/LIN/CAN FD interfaces *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 6]: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `LinSM`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm` and `Dem`, `NvM`, `WdgM`, `FiM` → MCAL (`Mcu`, `Pwm`, `Adc`, `Dio`, `Gpt`, `Can`, `Lin`). |
| **Networks** | CAN FD to `ZCU-FL` (ISO 11898-1/-2, little-endian payloads unless a service contract states otherwise), LIN 2.2A / ISO 17987 commander on private door sub-bus 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes, PID parity, enhanced checksum for 2.x signal frames and classic checksum for `0x3C`/`0x3D` diagnostic frames [Ref 5, Ref 7]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump class A or B per vehicle architecture [Ref 11]; anti-pinch validity window 9–16 V and −30 °C to +80 °C per QC/T 1210-2024 [Ref 4]. |
| **Quiescent current** | Sourced target <100 µA per 12 V always-on ECU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable supply [Ref 12]. |
| **Thermal / EMC** | H-bridge I2t thermal model with shutdown and cooldown *(150 °C illustrative)*; ISO 16750-2 excludes EMC, so CISPR 25, ISO 11452 and UN R10 apply separately [Ref 11]. |
| **Safety / security** | Published ASIL A power-window HARA [Ref 9]; catalogue ASIL-B *(illustrative pending OEM HARA)*; ISO 21448:2022 SOTIF for bump-vs-pinch discrimination; ISO/SAE 21434 TARA for SecOC and `0x27`/`0x29` diagnostic gates [Ref 7, Ref 8, Ref 9]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-DCM-FL` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Manual window lift with anti-pinch, central lock, no soft-close cinch or mirror fold | `SWC-DCMFL-LATCH` disables cinch; `SWC-DCMFL-MIR` limited to heating |
| `VAR-PSUV-001` (premium SUV) | One-touch up/down, soft-close cinch, mirror fold/heat/dim, front-drives-rear LIN master | Full 4 SWCs; hierarchical ZCU↔DCU↔smart-window UDSonLIN routing |
| `VAR-CVAN-001` (commercial van) | 24 V code E, reinforced latch/lock duty, no passenger convenience mirror fold | 24 V H-bridge qualification [Ref 11]; simplified mirror gating |

### 1.5 Diagram — front-left DCU physical and LIN commander topology

```mermaid
flowchart TD
  ZFL["ZCU-FL and ECU-BD-BCM"] -->|"CAN FD SecOC and E2E"| DCM["ECU-BD-DCM-FL edge DCU"]
  SRS["ECU-CH-SRS CrashUnlockReq"] -->|"Independent E2E via ZCU-FL"| DCM
  SW["Front-left window lock and handle switches"] --> DCM
  DCM --> LATCH["SWC-DCMFL-LATCH"]
  DCM --> WIN["SWC-DCMFL-WIN"]
  DCM --> MIR["SWC-DCMFL-MIR"]
  LATCH --> ACT["Latch cinch and lock actuators"]
  WIN --> HB["Window H-bridge Hall shunt and pinch strip"]
  HB --> MOT["Front-left window motor"]
  MIR --> MIRHW["Mirror fold heat and dim outputs"]
  DCM -->|"LIN 2.2A commander 0x3C and 0x3D"| REAR["ECU-BD-DCM-RL or smart window edge node"]
  DCM --> DIAG["SWC-DCMFL-DIAG"]
  HB --> DIAG
  DIAG --> DEM["Dcm and Dem"]
  TEST["Authorised tester via DoIP and ZCU-FL"] --> DEM
```

Traces: `REQ-BODY-DOOR-001`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-045`, `REQ-BD-DI-002`.

### 1.6 Diagram — local anti-pinch and latch safe-state power path

```mermaid
flowchart LR
  SUP["KL30 and crank dip monitor"] --> REG["Voltage validity 9 to 16 V"]
  CMD["Local switch or CAN FD WinCmd"] --> VAL["E2EXf and position normalisation"]
  REG --> VAL
  VAL --> DRV["Dual-inverted H-bridge enable"]
  DRV --> MOT["Window motor and regulator"]
  MOT --> CUR["Shunt current"]
  MOT --> HALL["Hall position and edges"]
  MOT --> STRIP["Pinch strip"]
  CUR --> EST["Force estimator and bump discrimination"]
  HALL --> EST
  STRIP --> EST
  EST -->|"Obstacle above 100 N limit"| REV["Reverse command within 100 ms assumption"]
  EST -->|"Hall or current fault"| CUT["Hardware cut-off and inhibit auto-up"]
  REV --> DRV
  CUT --> DRV
  CUT --> DEM["Dem event and CAN FD status to ZCU-FL"]
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-007`; 100 N / 4–200 mm normative [Ref 2, Ref 4], reversal timing *(assumption)*.

---
