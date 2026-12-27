# ECU-BD-DCM-RL Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-rl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-rl.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-DCM-RL` is the **rear-left door control function**: a logical ECU deployed as a rear-door smart edge node / `ZCU-RL` I/O island with local H-bridges, latch switches, Hall/current sensing and child-lock feedback [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02. Unlike the front corners, it has **no mirror fold channel** and adds a mechanical/electrical **rear door child lock** with independent interior handle inhibit and driver-controlled **window lockout**, plus participation in **front-drives-rear LIN** topology where a front door DCU or `ZCU-RL` acts as commander toward rear leaf NADs [Ref 14, Ref 15].

1. **Boot and normalisation.** HSM-verified A/B image boots AUTOSAR CP R24-11. `SWC-DCMRL-WIN` restores Hall end-stop normalisation from CRC-protected double-buffered NVM; corrupt or absent data forces `WIN_UNNORMALISED`, disabling one-touch and global close while keeping anti-pinch active for any permitted motion *(assumption)*.
2. **Authority and message validation.** CAN FD command I-PDUs from `ECU-BD-BCM` / `ECU-BD-DCM-FL` are verified by SecOC (MAC + freshness) at PduR and E2EXf (CRC/counter/Data-ID) at RTE [Ref 2, Ref 3]. Rear LIN responder frames carry payload counter + enhanced checksum; `CrashUnlockReq` from `ECU-CH-SRS` carries independent E2E and outranks comfort authentication [D4 derivation](../domains/04-body-comfort-lighting.md) §5.9.
3. **Latch, ajar and child lock.** `SWC-DCMRL-LATCH` samples primary/secondary latch switches, child-lock mechanism feedback and interior/exterior handle inputs (20 ms debounce *(illustrative)*), drives bounded lock/unlock actuation, and reports `AJAR`, `AJAR_UNKNOWN`, `LOCKED` and `CHILDLOCK_ACTIVE`; an engaged child lock is **never bypassed by crash unlock** (`REQ-BODY-DOOR-023`, `REQ-BODY-DOOR-028`).
4. **Local anti-pinch loop.** Rear-left window close runs in a 5 ms safety task inside the door I/O island: current + Hall edge-rate plausibility and end-of-travel signature trigger hardware H-bridge cut-off and reversal within FHTI <= 200 ms *(illustrative)*, independent of Ethernet and `HPC-CENTRAL` [Ref 9, Ref 10, Ref 11, Ref 12].
5. **Window lockout subordination.** Driver-controlled window lockout rejects rear local switch requests while keeping driver master control and **never overriding auto-reverse** (UN R21 5.8.4.2; `REQ-BODY-WIN-005`); lockout state is restored after power cycle from CRC-checked NVM *(assumption)*.
6. **Hierarchical diagnostics.** `SWC-DCMRL-DIAG` acts as UDSonLIN responder on `0x3C`/`0x3D` with a unique rear-left NAD; where the front-drives-rear topology routes through a front DCU as LIN commander, `ZCU-RL` routes DoIP/UDS to that DCU as diagnostic gateway rather than to every rear leaf NAD directly [Ref 5, Ref 6, D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-10].
7. **Sleep, wake and shedding.** LIN dominant wake pulse (250 us–5 ms, normative [Ref 7]) and local switch matrix qualify in the SBC; parked supply target < 100 uA at 12 V *(sourced target)* [Ref 13]; crank dip sheds non-safety comfort while retaining latch state, child-lock state and anti-pinch validity.

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-DCM-RL` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / local safety island.** Anti-pinch reversal and H-bridge cut-off stay local in the rear-left door node with FHTI <= 200 ms *(illustrative)* [D4 derivation](../domains/04-body-comfort-lighting.md) §1, G-03. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Rear-left H-bridges, latch/child-lock switches, current/Hall conditioning and LIN responder/commander channel sit near the harness in `ZCU-RL` / rear door edge node [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; 2-DCU / 4-DCU and front-drives-rear topologies are production-real [Ref 14, Ref 15]. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Global close choreography and OTA campaign control stay on `HPC-CENTRAL`; rear-left module executes authenticated commands and holds last safe state on timeout. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** `ZCU-RL` reset cannot hot-swap rear-left motor power stages to `ZCU-RR` without duplicated H-bridges; latch and child-lock state are mirrored as logic [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy rear door ECU binaries may persist on CAN FD during phased migration; no new DCM-RL function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-RL` I/O island with persistent rear-left door electronics; LIN responder to front commander or `ZCU-RL` commander to rear leaf nodes per variant [catalogue baseline; Ref 14, Ref 15]. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep safety core and SBC watchdog *(assumption)*; rear door-zone ICs support LIN/CAN and H-bridges with front-drives-rear [Ref 15]. |
| **Software stack** | AUTOSAR CP R24-11: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm`, `Dem`, `NvM`, `WdgM`, `FiM` → MCAL `Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt` [Ref 1, Ref 2, Ref 3, Ref 4]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian unless contract states otherwise) with SecOC + E2EXf; LIN 2.2A / ISO 17987 1–20 kbit/s (19.2 kbit/s typical), 1–8 bytes, enhanced checksum for signal frames and classic checksum for `0x3C`/`0x3D` [Ref 5, Ref 6, Ref 7]; physical NAD 0x01–0x7D, go-to-sleep 0x00, functional 0x7E single-frame only [Ref 5]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, load dump test A or B per vehicle architecture [Ref 8]; anti-pinch validity window 9–16 V and −30 °C to +80 °C per QC/T 1210-2024 [Ref 12]. |
| **Quiescent / output current** | Target < 100 uA per 12 V ECU parked *(sourced target)* [Ref 13]; LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` (<= 0.2 mA above +40 °C) for wake-capable KL30 supply [Ref 16]; E-22 outputs withstand >= 3× nominal for 30 min at `Tmax` [Ref 16]. The 01c < 1–2 mA per-module assumption is superseded [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. |
| **Thermal / EMC** | H-bridge junction derate at 110 °C and cut-off at 125 °C *(illustrative)* plus motor I2t model; ISO 16750-2 excludes EMC [Ref 8], so emissions/immunity are qualified under CISPR 25, ISO 11452 and UN R10 [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for pinch protection and crash unlock; ASIL A candidate from published power-window HARA [Ref 11]; ISO/SAE 21434 TARA-driven SecOC freshness, diagnostic authentication and HSM key storage *(assumption)* [Ref 3, Ref 17]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-DCM-RL` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Manual rear window or no rear power window; child lock retained; 2-DCU front-drives-rear | `SWC-DCMRL-WIN` disabled by configuration gate; `SWC-DCMRL-LATCH` and child lock active |
| `VAR-PSUV-001` (premium SUV) | Power rear windows with one-touch and anti-pinch, electric child lock, 4-DCU topology | Full `SWC-DCMRL-WIN` anti-pinch learning and `SWC-DCMRL-DIAG` UDSonLIN gateway |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced rear latch duty, window lockout mandatory, simplified comfort | 24 V eFuse trip curve, ISO 16750-2 code E qualification, retained child-lock and anti-pinch |

### 1.5 Diagram — logical and physical rear-left door topology

```mermaid
flowchart LR
  HPC["HPC-CENTRAL comfort policy"] -->|"1000BASE-T1 SOME-IP"| ZRL["ZCU-RL and DCM-RL I/O island"]
  BCM["ECU-BD-BCM and ECU-BD-DCM-FL commander"] -->|"CAN FD or LIN front drives rear"| ZRL
  SRS["ECU-CH-SRS crash signal"] -->|"CAN FD independent E2E"| ZRL
  ZRL --> LATCH["Rear-left latch lock and child-lock switches"]
  ZRL --> WIN["Rear-left window H-bridge Hall and current"]
  ZRL -->|"LIN responder or leaf commander"| LEAF["Rear-left smart window and leaf NADs"]
  LEAF -->|"0x3C and 0x3D UDSonLIN"| ZRL
  ZRL -->|"DoorStatus ChildLockState WinPos"| BCM
```

### 1.6 Diagram — power path, local safety loop and redundancy boundary

```mermaid
flowchart TB
  KL30["KL30 battery feed"] --> EFUSE["eFuse and rear door power distribution"]
  EFUSE --> SBC["SBC watchdog and LIN wake qualification"]
  SBC --> MCU["S32K3 MCU 5 ms safety task"]
  MCU -->|"Dual-inverted enable"| HB["Window and lock H-bridges"]
  KL30 --> HB
  SHUNT["Current shunt Hall edges and end-stop"] -->|"Independent hardware comparator"| CUT["Hardware H-bridge cut-off"]
  SHUNT -->|"ADC and GPT acquisition"| MCU
  MCU -->|"Reversal command within FHTI"| HB
  CUT --> HB
  CHILD["Mechanical child-lock feedback"] -->|"Independent interior release inhibit"| MCU
  ZRR["ZCU-RR peer logic mirror"] -.->|"Logic state only no I/O swap"| MCU
  SRS -->|"CrashUnlockReq with child-lock respect"| MCU
```

Traces: `REQ-BD-SF-002`, `REQ-BD-EN-005`, `REQ-BODY-DOOR-023`, `REQ-BODY-WIN-005`.

---
