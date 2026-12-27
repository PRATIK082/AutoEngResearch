# ECU-BD-HLD-L Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-l.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-HLD-L` is the **left front adaptive matrix headlamp driver function**: it converts E2E/SecOC-protected AFS and adaptive driving beam (ADB) commands from `HPC-ADAS` and `ECU-BD-LCM` via `ZCU-FL` into per-segment constant-current LED actuation, while maintaining a legally compliant dipped beam (Class C) under every fault, command loss, thermal overrun or supply dip. It is a **logical ECU function hosted in `ZCU-FL`**, not a separate metal enclosure; the physical front-left lamp module carries the LED matrix, constant-current driver ASIC/PMIC, local thermal sensor and leveling actuator, while the zone MCU runs the safety-relevant control SWCs *[Ref 1, Ref 3]*.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | `ECU-BD-HLD-L`, Adaptive Matrix Headlight ECU — Left, `WEB-B`, `ZCU-FL`, `S32K3 + LED matrix driver`, `CAN FD, LIN`, `ASIL-B`, `ZCU` | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; [D4 domain](../domains/04-body-comfort-lighting.md) §6 |
| Host / SoC class | `ZCU-FL` zonal MCU; catalogue `S32K3`-class MCU plus multi-channel constant-current LED matrix driver and local high-side eFuse channel *(illustrative selection)* | Catalogue SoC class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11: RTE/VFB, Com/PduR/CanIf/LinIf, E2E Transformer Profile 2, SecOC over CAN FD, Dem/FiM/Dcm/NvM/WdgM, UDS + UDSonLIN *[Ref 6, Ref 7, Ref 8, Ref 9]* | Standard-based |
| Safety target | ASIL B *(illustrative pending OEM HARA)*; safe state = compliant Class C low beam or lamps off if supply/thermal limit breached; AFS failure tell-tale non-flashing *[Ref 1]* | [Ref 1], [Ref 4], [Ref 5] |
| Power envelope | 12 V nominal, ISO 16750-2 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity *[Ref 10]*; matrix + DRL + turn peak 55 W and steady low-beam 28 W *(illustrative)*; sleep < 2 mA per lamp channel *(assumption)* | [Ref 10], rest *(illustrative)* / *(assumption)* |
| Thermal envelope | LED-board ambient -40 to 85 degC, driver junction up to 125 degC with derate start at 105 degC and hard cut at 125 degC *(illustrative)*; derate always terminates in compliant low beam before shutdown | *(illustrative)* |
| Timing envelope | ADB shading cyclohexic 20 ms, command-loss fallback under 100 ms, fault-handling time interval (FTTI) under 200 ms from fault to safe low beam *(illustrative)*; UN R48 automatic dipped-beam ON within 2 s below 1,000 lx and OFF in 5–300 s above 7,000 lx *[Ref 1, Ref 2]* | [Ref 1, Ref 2], rest *(illustrative)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-HLD-L` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Not primary.** Target ASIL B and FTTI under 200 ms *(illustrative)* permit ZCU hosting; a hardware eFuse/comparator cut-off on the LED driver board provides the fast local safe path without dedicated edge MCU *(assumption)*. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate.** Front-left lamp connector, CAN FD zone access, LIN matrix driver channel, eFuse group and thermal ADC all reside in the `ZCU-FL` I/O island. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Client only.** ADB object/shading planning runs on `HPC-ADAS`; power mode, variant coding and OTA campaign run on `HPC-CENTRAL`; this ECU consumes the resulting protected commands. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Active.** Right-hand `ECU-BD-HLD-R` mirrors shading symmetry state; peer `ZCU-FR` / `ECU-BD-LCM` can assert symmetric low-beam fallback on `ZCU-FL` heartbeat loss *(assumption)*; dual-inverted safety enable storage and independent watchdog cover latent faults. |
| **G5** | Certified supplier black box → retain `EDGE-LOCAL` | **Not used** for functional partitioning. The LED matrix driver is treated as an intelligent actuator with documented HSI and a hardware safe state, not a recertification boundary. |

**Gate path:** `G2` primary + `G4` failover/mirroring; `G1` conditional hardware-only cut-off island if OEM HARA allocates a shorter FTTI; `G3` command producer; `G5` unused. This matches canonical `G2 + G4` in [D4 domain](../domains/04-body-comfort-lighting.md) §6.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-HLD-L` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Optional matrix ADB; Class C/V passing beam + DRL + turn mandatory | Matrix segment count 12 *(illustrative)*; E/W/T classes disabled by coding if not type-approved |
| `VAR-PSUV-001` | Full matrix ADB with AHB shading, V/E/W/T AFS classes, cornering/bending T-signal, leveling | Matrix segment count 24–32 *(illustrative)*; UN R48/R123 market coding enabled |
| `VAR-CVAN-001` | Class C + V basic passing beam, DRL/turn, reinforced thermal duty for 24 V option | ADB and bending mode coded off; 24 V load-dump and eFuse trip curve variant *(assumption)* |

Variant coding is authenticated NVM with CRC and fails to compliant Class C low beam on invalid configuration; no source fork per variant (`REQ-BD-CF-001`, `REQ-BD-CF-003` in [D4 domain](../domains/04-body-comfort-lighting.md)).

---
