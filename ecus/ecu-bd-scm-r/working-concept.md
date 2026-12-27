# ECU-BD-SCM-R Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-r.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-SCM-R` is the **rear seat control function**: it commands rear seat heating, recline/fold actuators and rear occupancy sensing while protecting occupants from unintended fold, trap or thermal injury. It is a **logical ECU function hosted in `ZCU-RL` / `ZCU-RR`**, not a separate metal enclosure; persistent LIN smart edge nodes may carry the local fold motor H-bridge, heater power stage and Hall/latch sensors, while the zone MCU runs the safety-relevant control SWCs *[Ref 3, Ref 12]*. The ECU never inhibits emergency crash unlock or rear belt/airbag decisions owned by `ECU-CH-SRS` and `ECU-BD-BCM`.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | `ECU-BD-SCM-R`, Seat Control Module — Rear, `WEB-B`, `ZCU-RL / ZCU-RR`, `S32K3`, `LIN, CAN FD`, `ASIL-B`, `ZCU` | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; [D4 domain](../domains/04-body-comfort-lighting.md) §6 |
| Host / SoC class | `ZCU-RL` or `ZCU-RR` zonal MCU; catalogue `S32K3`-class MCU plus LIN smart seat edge nodes and smart high-side eFuse channels *(illustrative selection)* | Catalogue SoC class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11: RTE/VFB, Com/PduR/CanIf/LinIf, E2E Profile 2, SecOC over CAN FD, Dem/FiM/Dcm/NvM/WdgM, UDS + UDSonLIN *[Ref 7, Ref 8, Ref 9, Ref 10]* | Standard-based |
| Safety target | ASIL B *(illustrative pending OEM HARA)*; published power-window HARA yields ASIL A for unintended closing, so rear fold/trap ASIL requires OEM confirmation; safe state = fold motor stopped with latch held or reversed, heater eFuse open, occupancy marked INVALID | [Ref 4], [Ref 12], web-evidence G-03 |
| Power envelope | 12 V nominal, ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity *[Ref 11]*; rear heater pair 80 W, fold motor peak 12 A *(illustrative)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)*, eFuse channel <10 µA, low-Iq LDO <3 µA *[Ref 13]* | [Ref 11, Ref 13], rest *(illustrative)* |
| Thermal envelope | Seat edge-node ambient -40 to 85 degC; heater mat NTC cut-out at 48 degC and derate from 42 degC, eFuse thermal foldback *(illustrative)* | *(illustrative)* |
| Timing envelope | Fold H-bridge cut-off <=20 ms and trap reversal command <=100 ms from threshold crossing *(assumption)*; LIN 19.2 kbit/s slot 20 ms, frame timeout 150 ms, CAN FD 50 ms cycle / 300 ms timeout *(illustrative)*; wake qualification 10 ms and sleep delay 2–5 s *(assumption)* | *(illustrative)* / *(assumption)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-SCM-R` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Conditional.** If OEM HARA sets fold-trap FTTI below 20 ms, a local latch comparator and H-bridge cut-off in the seat edge node provide the fast path; otherwise ZCU-hosted control with 20 ms cut-off is sufficient *(assumption)*. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate.** Rear-seat LIN bus, eFuse groups, CAN FD zone access and occupancy aggregation reside in `ZCU-RL` / `ZCU-RR`. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Client only.** Cabin comfort policy, power-mode arbitration and signed OTA campaigns run on `HPC-CENTRAL`; rear seat SWCs consume protected commands. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Active.** `ECU-BD-SCM-D` / `ECU-BD-SCM-P` and peer `ZCU-FL` mirror heater shed state and seat-fold authorization; loss of zone heartbeat freezes actuators and holds last safe latch state. |
| **G5** | Certified supplier black box → retain `EDGE-LOCAL` | **Not used** for functional partitioning. The smart seat node is treated as an intelligent actuator with documented hardware safe state and HSI, not a recertification boundary. |

**Gate path:** `G2` primary + `G1` conditional local fold cut-off + `G4` peer state mirroring; matches canonical `G2 + G1` in [D4 domain](../domains/04-body-comfort-lighting.md) §6.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-SCM-R` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Rear bench heater only; fold disabled; occupancy reported as two-zone pressure mat | Fold SWC inhibited by coding; two heater channels; no rear recline motor |
| `VAR-PSUV-001` | 60/40 split fold, recline, heated rear outboard seats, rear occupancy classification | Four heater channels; dual fold latches; Hall end-stop learn; LIN NADs variant-generated |
| `VAR-CVAN-001` | Reinforced rear heater duty, no fold; 24 V option load-shed policy | 24 V eFuse trip curve and higher NTC derate margin; fold eFuse disabled |

Variant coding is authenticated NVM with CRC and monotonic version; invalid coding disables fold and heater actuators and reports occupancy INVALID (`REQ-SCMR-CF-001`).

---
