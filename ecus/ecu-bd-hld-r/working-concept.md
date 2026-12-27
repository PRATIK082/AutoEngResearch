# ECU-BD-HLD-R Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-r.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-HLD-R` is the **right front adaptive matrix headlamp driver function**: it converts E2E/SecOC-protected AFS and adaptive driving beam (ADB) commands from `HPC-ADAS` and `ECU-BD-LCM` via `ZCU-FR` into per-segment constant-current LED actuation, while preserving a legally compliant dipped beam (Class C) under every fault, command loss, thermal overrun or supply dip. It is a **logical ECU function hosted in `ZCU-FR`**, not a separate metal enclosure; the physical front-right lamp module carries the LED matrix, constant-current driver, NTC sensor and levelling actuator, while the zone MCU runs the safety-relevant SWCs *[Ref 1, Ref 3, Ref 14]*. Left/right symmetry is supervised against peer `ECU-BD-HLD-L` so asymmetric glare cannot persist.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | `ECU-BD-HLD-R`, Adaptive Matrix Headlight ECU — Right, `WEB-B`, `ZCU-FR`, `S32K3 + LED matrix driver`, `CAN FD, LIN`, `ASIL-B`, `ZCU` | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; [D4 domain](../domains/04-body-comfort-lighting.md) §6 |
| Host / SoC class | `ZCU-FR` zonal MCU; catalogue `S32K3`-class MCU plus multi-channel constant-current LED matrix driver and high-side eFuse channel *(illustrative selection)* | Catalogue SoC class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11: RTE/VFB, Com/PduR/CanIf/LinIf, E2E Transformer Profile 2, SecOC over CAN FD, Dem/FiM/Dcm/NvM/WdgM, UDS + UDSonLIN *[Ref 7, Ref 8, Ref 9, Ref 10]* | Standard-based |
| Safety target | ASIL B *(illustrative pending OEM HARA)*; safe state = compliant Class C low beam or all affected sources off if Class C itself faulty; non-flashing AFS failure tell-tale *[Ref 1]* | [Ref 1, Ref 4, Ref 5] |
| Power envelope | 12 V nominal, ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity *[Ref 11]*; matrix + DRL + turn peak 55 W, steady low beam 28 W *(illustrative)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)* with driver standby <10 µA *[Ref 13]* | [Ref 11, Ref 13], rest *(illustrative)* |
| Thermal envelope | LED-board ambient -40 to 85 degC; driver junction up to 125 degC, derate from 105 degC, hard cut at 125 degC *(illustrative)*; derate always terminates in compliant low beam before shutdown | *(illustrative)* |
| Timing envelope | ADB shading cyclohexic 20 ms, command-loss fallback under 100 ms, FTTI under 200 ms *(illustrative)*; **UN R48 Annex 13 normative**: dipped beam ON <=2 s below 1,000 lx, OFF >5 s and <=300 s above 7,000 lx; ADB OFF above 7,000 lx *[Ref 1, Ref 2]*; SAE J3069 sudden-appearance adaptation <=2.5 s (~1.1 s typical) *[Ref 15]*; indicator 90 ± 30/min, <=1 s ON, <=1.5 s extinction *[Ref 1]* | [Ref 1, Ref 2, Ref 15], rest *(illustrative)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-HLD-R` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Not primary.** Target ASIL B and FTTI under 200 ms *(illustrative)* permit `ZCU-FR` hosting; lamp-side hardware comparator and eFuse cut-off provide the fast local safe path *(assumption)*. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate.** Front-right lamp connector, CAN FD zone access, LIN matrix driver channel, eFuse group and thermal ADC reside in `ZCU-FR`. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Client only.** ADB shading planning and V/E/W/T predicate fusion run on `HPC-ADAS`; power mode, coding and OTA campaigns run on `HPC-CENTRAL`. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Active.** Peer `ECU-BD-HLD-L` mirrors `PeerShadingState` for left/right symmetry; `ZCU-FL` / `ECU-BD-LCM` can assert symmetric Class C fallback on `ZCU-FR` heartbeat loss *(assumption)*. |
| **G5** | Certified supplier black box → retain `EDGE-LOCAL` | **Not used** for functional partitioning. The LED matrix driver is an intelligent actuator with documented HSI and hardware safe state. |

**Gate path:** `G2` primary + `G4` symmetry/failover, matching canonical `G2 + G4` in [D4 domain](../domains/04-body-comfort-lighting.md) §6.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-HLD-R` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Optional matrix ADB; Class C/V passing beam + DRL + turn mandatory | Matrix segment count 12 *(illustrative)*; E/W/T classes disabled by coding if not type-approved |
| `VAR-PSUV-001` | Full matrix ADB with AHB shading, V/E/W/T AFS classes, bending T-signal, levelling | Matrix segment count 24–32 *(illustrative)*; UN R48/R123 and UN R149 market coding enabled |
| `VAR-CVAN-001` | Class C + V passing beam, DRL/turn, reinforced thermal duty for 24 V option | ADB and bending mode coded off; 24 V load-dump and eFuse trip curve variant |

Variant coding is authenticated NVM with CRC and monotonic version; invalid CRC defaults to compliant Class C low beam (`REQ-HLDR-CF-001`).

---
