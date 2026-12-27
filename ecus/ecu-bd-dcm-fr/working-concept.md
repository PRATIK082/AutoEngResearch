# ECU-BD-DCM-FR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-fr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fr.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-DCM-FR` is the **front-right door control function**: a logical ECU deployed as a persistent door-zone smart edge node / `ZCU-FR` I/O partition with its own local H-bridge and sensing island [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02. It owns right-front latch and lock actuation, ajar/half-latch qualification, one-touch window lift with local anti-pinch reversal, passenger mirror fold/heating commands and right-side LIN commander duties toward leaf smart-window or rear-right nodes in a front-drives-rear topology [Ref 15, Ref 16].

1. **Boot and normalisation.** HSM-verified A/B image boots AUTOSAR CP R24-11. `SWC-DCMFR-WIN` reconstructs Hall position from CRC-checked double-buffered NVM; absent or corrupt NVM forces `WIN_UNNORMALISED`, inhibits one-touch close and global close, and keeps anti-pinch active for manual motion *(assumption)*.
2. **Authority and message validation.** CAN FD I-PDUs from `ECU-BD-BCM` / `ECU-BD-PEPS` are checked by SecOC (MAC + freshness) at PduR and E2EXf (CRC + counter + Data-ID) at RTE [Ref 1, Ref 2, Ref 3]. The independently E2E-monitored `CrashUnlockReq` from `ECU-CH-SRS` dominates comfort authentication; an absent heartbeat never asserts unlock [D4 derivation](../domains/04-body-comfort-lighting.md) §5.9.
3. **Latch and ajar veto.** `SWC-DCMFR-LATCH` samples primary/secondary latch switches and handle debounce (20 ms *(illustrative)*), drives bounded lock/unlock actuation (350 ms *(illustrative)* with current cut-off), and reports `AJAR`, `AJAR_UNKNOWN` or `LOCKED` over LIN and CAN FD so walk-away locking is vetoed on any unlatched state (`REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-015`).
4. **Local anti-pinch loop.** Window close executes in a 5 ms safety task entirely inside the door I/O island: motor current, Hall edge rate and end-of-travel signature are plausibility-checked; a threshold breach cuts the H-bridge and commands reversal within FHTI <= 200 ms *(illustrative)*, never depending on `HPC-CENTRAL` or 1000BASE-T1 [Ref 9, Ref 10, Ref 11, Ref 12].
5. **Mirror and convenience integration.** On valid `LockState` and `MirrorFoldCmd`, the door function commands fold/unfold, electrochromic dimming and mirror heating with eFuse supervision and thermal foldback; fold obstruction stops the fold motor and reports a Dem event.
6. **Hierarchical diagnostics.** `SWC-DCMFR-DIAG` acts as UDSonLIN responder on `0x3C`/`0x3D` toward `ZCU-FR` and as LIN commander to right-side leaf NADs where the front-drives-rear topology is coded [Ref 5, Ref 6]; protected `0x2E`/`0x2F`/`0x31` operations require `0x27` SecurityAccess or `0x29` Authentication [Ref 4, Ref 6].
7. **Sleep, wake and shedding.** Wake qualification of LIN dominant pulse (250 us–5 ms, normative [Ref 7]) and local switch matrix occurs in the SBC before MCU wake; parked supply target < 100 uA at 12 V *(sourced target)* [Ref 14]; on cold-crank shed the mirror heater and convenience loads drop while latch state and anti-pinch remain available.

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-DCM-FR` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / local safety island.** Anti-pinch reversal and H-bridge cut-off stay local in the door node with FHTI <= 200 ms *(illustrative)*; no separate central safety ECU is created [D4 derivation](../domains/04-body-comfort-lighting.md) §1, G-03. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Right-front door H-bridges, latch switches, hall/current conditioning and LIN commander channel are physically near the harness in `ZCU-FR` / door edge node [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; production DCUs persist [Ref 15, Ref 16]. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Global close policy, welcome choreography and OTA campaign control stay on `HPC-CENTRAL`; `ECU-BD-DCM-FR` executes authenticated commands and holds last safe state on timeout. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** `ZCU-FR` reset or Ethernet loss cannot hot-swap the front-right door power stages to `ZCU-FL` without duplicated H-bridges; latch state is mirrored as logic and the crash-unlock path remains local [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy door ECU binaries may persist on CAN FD during phased migration; no new DCM-FR function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FR` I/O island with persistent front-right door control electronics; LIN commander toward right-side leaf nodes in front-drives-rear variants [catalogue baseline; Ref 15, Ref 16]. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep safety core and SBC watchdog *(assumption)*; door-zone integrated ICs with CAN FD + LIN transceivers and H-bridges are production-real [Ref 16]. |
| **Software stack** | AUTOSAR CP R24-11: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm`, `Dem`, `NvM`, `WdgM`, `FiM` → MCAL `Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt` [Ref 1, Ref 2, Ref 3, Ref 4]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian payloads unless contract states otherwise) with SecOC + E2EXf; LIN 2.2A / ISO 17987 sub-bus 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes, enhanced checksum for signal frames and classic checksum for diagnostic frames `0x3C`/`0x3D` [Ref 5, Ref 6, Ref 7]; UDSonLIN NAD 0x01–0x7D physical, 0x7E functional single-frame only [Ref 5]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start, load dump test A or B per vehicle electrical architecture [Ref 8]; QC/T 1210-2024 anti-pinch operating window 9–16 V and −30 °C to +80 °C [Ref 13]. |
| **Quiescent / output current** | Target < 100 uA per 12 V ECU parked *(sourced target)* [Ref 14]; LV 124 E-19 closed-circuit <= 0.1 mA averaged over 12 h at `T <= 40 °C` and <= 0.2 mA above +40 °C for wake-capable Terminal 30 supply [Ref 18]; E-22 outputs withstand >= 3× nominal load for 30 min at `Tmax` [Ref 18]. 01c mA-class < 1–2 mA module allocation is superseded by the µA budget [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. |
| **Thermal / EMC** | H-bridge junction derate at 110 °C and thermal cut-off at 125 °C *(illustrative)*; window motor I2t thermal model per `REQ-BODY-WIN-006`; ISO 16750-2 excludes EMC [Ref 8], so emissions/immunity are qualified under CISPR 25, ISO 11452 and UN R10 [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for pinch protection and crash unlock; ASIL A candidate from published power-window HARA [Ref 12]; ISO/SAE 21434 TARA-driven SecOC freshness, diagnostic authentication and HSM key storage *(assumption)* [Ref 3, Ref 17]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-DCM-FR` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Manual fold mirror, no mirror heat, 2-door LIN cluster, front-drives-front only | `SWC-DCMFR-LATCH` disables fold/heat channels at NVM configuration gate; `SWC-DCMFR-DIAG` reduced NAD table |
| `VAR-PSUV-001` (premium SUV) | Power fold + dimming + heat, one-touch auto-up with global close, front-drives-rear LIN command | Full `SWC-DCMFR-WIN` anti-pinch learning and `SWC-DCMFR-DIAG` hierarchical UDSonLIN gateway |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced lock actuator duty, no passenger one-touch auto-up | 24 V eFuse trip curve, ISO 16750-2 code E qualification, anti-pinch retained for any powered closing |

### 1.5 Diagram — logical and physical front-right door topology

```mermaid
flowchart LR
  HPC["HPC-CENTRAL comfort policy"] -->|"1000BASE-T1 SOME-IP"| ZFR["ZCU-FR and DCM-FR I/O island"]
  BCM["ECU-BD-BCM and ECU-BD-PEPS"] -->|"CAN FD SecOC and E2EXf"| ZFR
  SRS["ECU-CH-SRS crash signal"] -->|"CAN FD independent E2E"| ZFR
  ZFR --> LATCH["Front-right latch lock and ajar switches"]
  ZFR --> WIN["Passenger window H-bridge Hall and current"]
  ZFR --> MIR["Mirror fold dim and heater outputs"]
  ZFR -->|"LIN 2.2A commander 19.2 kbit/s"| LEAF["Right-side smart window and rear-right leaf NADs"]
  LEAF -->|"0x3C and 0x3D UDSonLIN"| ZFR
  ZFR -->|"DoorStatus WinPos PinchEvent"| BCM
```

### 1.6 Diagram — power path, local safety loop and redundancy boundary

```mermaid
flowchart TB
  KL30["KL30 battery feed"] --> EFUSE["eFuse and door power distribution"]
  EFUSE --> SBC["SBC watchdog and wake qualification"]
  SBC --> MCU["S32K3 MCU 5 ms safety task"]
  MCU -->|"Dual-inverted enable"| HB["Window and lock H-bridges"]
  KL30 --> HB
  SHUNT["Current shunt Hall edges and end-stop"] -->|"Independent hardware comparator"| CUT["Hardware H-bridge cut-off"]
  SHUNT -->|"ADC and GPT acquisition"| MCU
  MCU -->|"Reversal command within FHTI"| HB
  CUT --> HB
  ZFL["ZCU-FL peer logic mirror"] -.->|"Logic state only no I/O swap"| MCU
  SRS -->|"CrashUnlockReq bypasses comfort auth"| MCU
```

Traces: `REQ-BD-SF-002`, `REQ-BD-EN-005`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-028`.

---
