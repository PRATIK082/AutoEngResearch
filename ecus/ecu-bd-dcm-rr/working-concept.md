# ECU-BD-DCM-RR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-rr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-rr.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-DCM-RR` is the **rear-right door control function**: a logical ECU deployed as a rear-door smart edge node / `ZCU-RR` I/O island with local H-bridges, latch and child-lock switches, Hall/current sensing and eFuse supervision [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02. It owns rear-right latch/lock actuation, rear window anti-pinch under driver window lockout, rear child lock, and rear-right LIN diagnostics in a front-drives-rear topology [Ref 14, Ref 15]. Because `ZCU-RR` also hosts `ECU-BD-PTG` and `ECU-BD-KICK`, the rear-right door function shares the zone power budget and load-shed order with the power tailgate while keeping its own independent anti-pinch cut-off path.

1. **Boot and normalisation.** HSM-verified A/B image boots AUTOSAR CP R24-11. `SWC-DCMRR-WIN` restores Hall end-stop normalisation from CRC-checked double-buffered NVM; corrupt or absent data forces `WIN_UNNORMALISED`, inhibits one-touch/global close and keeps anti-pinch active for manual motion *(assumption)*.
2. **Authority and message validation.** CAN FD command I-PDUs from `ECU-BD-BCM` / `ECU-BD-DCM-FR` are checked by SecOC (MAC + freshness) at PduR and E2EXf (CRC/counter/Data-ID) at RTE [Ref 2, Ref 3]; `CrashUnlockReq` from `ECU-CH-SRS` has independent E2E and top priority, while an absent heartbeat never asserts unlock [D4 derivation](../domains/04-body-comfort-lighting.md) §5.9.
3. **Latch, ajar and child lock.** `SWC-DCMRR-LATCH` samples primary/secondary latch and child-lock feedback with 20 ms debounce *(illustrative)*, drives bounded lock/unlock actuation, reports `AJAR` / `AJAR_UNKNOWN` / `LOCKED` / `CHILDLOCK_ACTIVE`, and **never bypasses an engaged child lock** on crash unlock (`REQ-BODY-DOOR-023`, `REQ-BODY-DOOR-028`).
4. **Local anti-pinch loop.** Rear-right window close executes in a 5 ms safety task inside the door I/O island: current + Hall plausibility and independent hardware comparator trigger H-bridge cut-off and reversal within FHTI <= 200 ms *(illustrative)*, independent of `HPC-CENTRAL`, Ethernet and tailgate motor control [Ref 9, Ref 10, Ref 11, Ref 12].
5. **eFuse and zone power arbitration.** Each rear-right motor and lock group is eFuse-protected with current/temperature feedback; on overcurrent or thermal stress the affected group trips while crash unlock and manual mechanical release remain available. Under cold-crank shed the window comfort loads yield before latch state and exterior lighting [D4 derivation](../domains/04-body-comfort-lighting.md) §5.8.
6. **Hierarchical diagnostics.** `SWC-DCMRR-DIAG` acts as UDSonLIN responder on `0x3C`/`0x3D` with unique rear-right NAD; where the front-right DCU commands rear NADs, `ZCU-RR` routes DoIP/UDS through that DCU as diagnostic gateway and detects schedule starvation [Ref 5, Ref 6, D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-10].
7. **Sleep, wake and µA budget.** LIN dominant wake pulse (250 us–5 ms, normative [Ref 7]) and local switch matrix qualify in the SBC; parked supply target < 100 uA at 12 V *(sourced target)* [Ref 13], reconciled against LV 124 E-19 [Ref 16] and the `ZCU-RR` + tailgate aggregate budget.

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-DCM-RR` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / local safety island.** Anti-pinch reversal and hardware H-bridge cut-off stay local in the rear-right door node with FHTI <= 200 ms *(illustrative)* [D4 derivation](../domains/04-body-comfort-lighting.md) §1, G-03. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Rear-right H-bridges, eFuse groups, latch/child-lock switches and LIN channel sit near the harness in `ZCU-RR` / rear-right door edge node [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; 2-DCU / 4-DCU and front-drives-rear topologies are production-real [Ref 14, Ref 15]. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Global close choreography and OTA campaign control stay on `HPC-CENTRAL`; rear-right door executes authenticated commands and holds last safe state on timeout. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** `ZCU-RR` reset cannot hot-swap rear-right door power stages to `ZCU-RL` without duplicated H-bridges; latch/child-lock state is mirrored as logic [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy rear door ECU binaries may persist on CAN FD during phased migration; no new DCM-RR function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-RR` I/O island with persistent rear-right door electronics; co-located with `ECU-BD-PTG` / `ECU-BD-KICK` zone loads but with separate eFuse groups and anti-pinch loop [catalogue baseline; Ref 14, Ref 15]. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep safety core and SBC watchdog *(assumption)*; rear door-zone ICs support LIN/CAN and H-bridges with front-drives-rear [Ref 15]. |
| **Software stack** | AUTOSAR CP R24-11: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm`, `Dem`, `NvM`, `WdgM`, `FiM` → MCAL `Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt` [Ref 1, Ref 2, Ref 3, Ref 4]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian unless contract states otherwise) with SecOC + E2EXf; LIN 2.2A / ISO 17987 1–20 kbit/s (19.2 kbit/s typical), 1–8 bytes, enhanced checksum for signal frames and classic checksum for `0x3C`/`0x3D` [Ref 5, Ref 6, Ref 7]; physical NAD 0x01–0x7D, go-to-sleep 0x00, functional 0x7E single-frame only [Ref 5]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, load dump test A or B per vehicle architecture [Ref 8]; anti-pinch validity window 9–16 V and −30 °C to +80 °C per QC/T 1210-2024 [Ref 12]. |
| **Quiescent / output current** | Target < 100 uA per 12 V ECU parked *(sourced target)* [Ref 13]; LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` (<= 0.2 mA above +40 °C) for wake-capable KL30 supply [Ref 16]; E-22 outputs withstand >= 3× nominal for 30 min at `Tmax` [Ref 16]. Aggregate `ZCU-RR` + tailgate + door sleep must stay within the µA budget [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. |
| **Thermal / EMC** | H-bridge junction derate at 110 °C and cut-off at 125 °C *(illustrative)* plus motor I2t model; ISO 16750-2 excludes EMC [Ref 8], so emissions/immunity are qualified under CISPR 25, ISO 11452 and UN R10 [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for pinch protection and crash unlock; ASIL A candidate from published power-window HARA [Ref 11]; ISO/SAE 21434 TARA-driven SecOC freshness, diagnostic authentication and HSM key storage *(assumption)* [Ref 3, Ref 17]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-DCM-RR` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Manual rear window or no rear power window; child lock retained; no power tailgate | `SWC-DCMRR-WIN` gated off; `SWC-DCMRR-LATCH` and child lock active; `SWC-DCMRR-DIAG` reduced NAD table |
| `VAR-PSUV-001` (premium SUV) | Power rear window with one-touch and anti-pinch, electric child lock, power tailgate co-hosted in `ZCU-RR` | Full `SWC-DCMRR-WIN` learning; zone shed order separates door window from `ECU-BD-PTG` eFuse groups |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced latch duty, window lockout mandatory, cargo-zone loads | 24 V eFuse trip curve, ISO 16750-2 code E qualification, retained child-lock and anti-pinch |

### 1.5 Diagram — logical and physical rear-right door topology

```mermaid
flowchart LR
  HPC["HPC-CENTRAL comfort policy"] -->|"1000BASE-T1 SOME-IP"| ZRR["ZCU-RR and DCM-RR I/O island"]
  BCM["ECU-BD-BCM and ECU-BD-DCM-FR commander"] -->|"CAN FD or LIN front drives rear"| ZRR
  SRS["ECU-CH-SRS crash signal"] -->|"CAN FD independent E2E"| ZRR
  ZRR --> LATCH["Rear-right latch lock and child-lock switches"]
  ZRR --> WIN["Rear-right window H-bridge Hall and current"]
  ZRR --> EFUSE["Door eFuse groups separate from tailgate"]
  EFUSE --> PTG["ECU-BD-PTG and ECU-BD-KICK zone loads"]
  ZRR -->|"LIN responder or leaf commander"| LEAF["Rear-right smart window and leaf NADs"]
  LEAF -->|"0x3C and 0x3D UDSonLIN"| ZRR
  ZRR -->|"DoorStatus ChildLockState WinPos"| BCM
```

### 1.6 Diagram — power path, eFuse isolation and redundancy boundary

```mermaid
flowchart TB
  KL30["KL30 battery feed"] --> EFUSE["Rear-right eFuse groups door and tailgate"]
  EFUSE --> SBC["SBC watchdog and LIN wake qualification"]
  SBC --> MCU["S32K3 MCU 5 ms safety task"]
  MCU -->|"Dual-inverted enable"| HB["Window and lock H-bridges"]
  KL30 --> HB
  SHUNT["Current shunt Hall edges and end-stop"] -->|"Independent hardware comparator"| CUT["Hardware H-bridge cut-off"]
  SHUNT -->|"ADC and GPT acquisition"| MCU
  MCU -->|"Reversal command within FHTI"| HB
  CUT --> HB
  CHILD["Mechanical child-lock feedback"] -->|"Independent interior release inhibit"| MCU
  ZRL["ZCU-RL peer logic mirror"] -.->|"Logic state only no I/O swap"| MCU
  SRS -->|"CrashUnlockReq with child-lock respect"| MCU
```

Traces: `REQ-BD-SF-002`, `REQ-BD-EN-005`, `REQ-BODY-DOOR-023`, `REQ-BODY-WIN-005`.

---
