# ECU-BD-CLIM-Z Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-clim-z.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-clim-z.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-CLIM-Z` is the **multi-zone cabin climate control function**: it arbitrates driver, passenger and rear setpoints, distributes air through LIN blend/flap actuators, commands front and rear blower power stages, and guarantees windscreen defrost and demist capability under faults. It is a **logical ECU function hosted in `ZCU-FL`** with a G3 client interface to `HPC-CENTRAL` for HMI/route preconditioning; air-handling power electronics and rear blower feed may persist at edge modules fed by `ZCU-RL`/`ZCU-RR` *[Ref 3, Ref 13]*. The safety-relevant part is **defrost/defog visibility** (ASIL B *illustrative*), not comfort temperature tracking.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | `ECU-BD-CLIM-Z`, Multi-Zone Climate Control ECU, `WEB-B`, `ZCU-FL`, `S32K3`, `LIN, CAN FD, SOME/IP`, `ASIL-B`, `ZCU` | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; [D4 domain](../domains/04-body-comfort-lighting.md) §6 |
| Host / SoC class | `ZCU-FL` zonal MCU; catalogue `S32K3`-class MCU plus 5–8 LIN flap actuators and front/rear LIN blower modules *(illustrative selection)* | Catalogue SoC class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11: RTE/VFB, Com/PduR/CanIf/LinIf, SOME/IP client gateway, E2E Profile 2, SecOC on defrost override, Dem/FiM/Dcm/NvM/WdgM, UDS + UDSonLIN *[Ref 4, Ref 5, Ref 6, Ref 7]* | Standard-based |
| Safety target | ASIL B *(illustrative pending OEM HARA)* restricted to **defrost/demist visibility**; comfort temperature control is QM; safe state = defrost flap position plus maximum available blower with recirculation OFF when defrost command is valid, or all air-handling actuators held if power/actuator fault prevents safe position | [Ref 8], web-evidence G-08 |
| Power envelope | 12 V nominal, ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity *[Ref 9]*; front + rear blower peak 420 W *(illustrative)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)* with blower controller standby <10 µA *[Ref 10]* | [Ref 9, Ref 10], rest *(illustrative)* |
| Thermal envelope | Flap actuator and blower-module ambient -40 to 85 degC; blower MOSFET junction derate from 105 degC and cut at 125 degC *(illustrative)* | *(illustrative)* |
| Timing envelope | LIN 19.2–20 kbit/s *(illustrative)* with 20–50 ms flap/blower slots, 150 ms frame timeout; flap full travel 2–5 s *(sourced representative range)*; defrost command-to-airflow response <=2 s *(assumption)*; setpoint tracking 0.1 K, disturbance rejection 0.3 K *(research-controller reference target)* *[Ref 13]* | [Ref 13], rest *(illustrative)* / *(assumption)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-CLIM-Z` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Not primary.** Defrost FTTI is seconds-scale *(assumption)*, permitting `ZCU-FL` hosting; hardware recirculation-flap default spring and blower eFuse provide a local safe path. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate.** Front/rear LIN flap master, blower eFuse groups, CAN FD zone access and cabin sensor fusion reside in `ZCU-FL`. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Client only.** Cabin HMI, navigation preconditioning and signed OTA campaigns run on `HPC-CENTRAL`; defrost override can originate from `ECU-BD-RLS` / `ECU-BD-BCM` via the zone path. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Active.** `ECU-BD-HVAC` air-handling module and `ZCU-RL`/`ZCU-RR` rear blower feed mirror defrost state; loss of `ZCU-FL` heartbeat commands rear blower to defrost-default via peer path *(assumption)*. |
| **G5** | Certified supplier black box → retain `EDGE-LOCAL` | **Not used** for functional partitioning. LIN blower and flap modules are intelligent actuators with documented HSI and hardware default position. |

**Gate path:** `G2` primary + `G3` client + `G4` peer defrost failover; matches canonical `G2 + G3 client` in [D4 domain](../domains/04-body-comfort-lighting.md) §6 with G08 topology correction.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-CLIM-Z` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Single-zone driver climate + defrost; rear air distribution disabled | 5 LIN flap nodes, front blower only; rear bridge coded off; heat-pump setpoint limits |
| `VAR-PSUV-001` | Three-zone driver/passenger/rear, 5–8 LIN flap nodes, rear LIN blower, automatic demist | 8 LIN flap nodes, rear blower eFuse group, humidity and rain/light sensor inputs |
| `VAR-CVAN-001` | Reinforced front blower and recirculation duty, rear ventilation only | 24 V blower and eFuse trip curve, 6 LIN flap nodes, defrost priority unchanged |

Variant coding is authenticated NVM with CRC and monotonic version; invalid CRC defaults to defrost-capable single-zone mode with recirculation OFF (`REQ-CLIMZ-CF-001`).

---
