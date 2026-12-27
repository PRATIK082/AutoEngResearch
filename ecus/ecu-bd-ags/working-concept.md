# ECU-BD-AGS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ags.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ags.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-AGS` is the **front active grille shutter and active aerodynamic flap controller**. It arbitrates cooling-air demand from the powertrain thermal system against vehicle-speed aerodynamic drag benefit, drives a spring-return fail-open shutter actuator over a local LIN responder sub-bus, monitors position, motor current and obstruction, and enforces a **hardware fail-open default** (shutter OPEN) on loss of supply, loss of LIN communication, stall, obstruction, overtemperature or crash/pedestrian-protection intervention. The logical controller resides in the `ZCU-FL` QM partition; the shutter and front lower air-flap actuators are **persistent smart LIN edge nodes** in the front fascia, matching D4 gap `G-02` [Ref 16]. Where a CAN FD actuator edge node is selected for high-current multi-flap hardware, the same logical function and fail-open contract apply *(assumption: variant-dependent packaging)*.

**Functional boundary.** `ECU-BD-AGS` commands grille shutter slat angle and optional front lower / underbody aero flaps only. It **never** commands ride height, braking, steering, propulsion torque, hood/pyro deployment or OBD MIL/IUPR state. Ride-height drag/stance control stays with `ECU-CH-ASUS` / `ECU-CH-ARS` *(assumption: chassis domain ownership)*; active-hood pyrotechnics and pedestrian impact confidence stay with `ECU-CH-PED-PROT` / `ECU-CH-CRASH`; authoritative OBD, IUPR and OBM status stay with the homologated `ECU-PT-ECM` / `ECU-PT-PCM` under UN R154 [2026/1130] and UN R83 [Ref 1, Ref 2, Ref 3].

**Why a separate canonical ID is required.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19 records that D4 `G-02` confirms persistent smart edge ECUs alongside ZCUs, yet no existing D4 or D1 ID owns active grille shutter, air-flap or ride-height aerodynamic drag actuation with its own LIN/CAN edge node and fail-open default. UN R154 / R83 set the CO2, fuel-consumption and emissions test basis that motivates shutter closure, while pedestrian-protection interaction imposes hard fail-open and non-interference boundaries that cannot be absorbed by a lighting, wiper or cooling-fan SWC *(assumption: domain arbitration)*.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | Wave B discovered `ECU-BD-AGS`, Active Grille Shutter / Active Aerodynamics Controller, `P2`, `Production`, `D4`; **not** among the 153 entries of the master catalogue | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19, §2.1 |
| Host / SoC class | Logical policy in `ZCU-FL` `S32K3`-class MCU *(illustrative selection per D4 catalogue)* plus persistent LIN smart shutter actuator node(s) with H-bridge, Hall/potentiometer position sensing and current sense; optional CAN FD multi-flap edge node *(assumption)* | D4 `G-02` [Ref 16]; catalogue `S32K3` class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11 (R26-11 target baseline): RTE/VFB, Com/PduR/CanIf/LinIf, CAN FD E2E Profile 2 / Profile 5 + SecOC on safety-adjacent crash/pedestrian PDUs, LIN 2.2A / ISO 17987-3 commander with enhanced checksum + payload counter, Dem/FiM/Dcm/NvM/WdgM, UDS on DoIP/DoCAN and UDSonLIN `0x3C`/`0x3D` [Ref 4, Ref 5, Ref 6, Ref 7, Ref 13] | Standard-based |
| Safety target | **QM** logical function *(assumption pending OEM HARA)*; ASIL-B *(illustrative)* QM-to-ASIL FFI interface toward `ZCU-FL` pedestrian/crash partitions; hardware spring-return fail-open is an independent mechanical safe state; ISO 26262-9:2018 Clause 5.4.9 / Table 1 dependent-failure and SEooC-FFI caveats apply [Ref 8, Ref 9] | *(assumption)*; [Ref 8, Ref 9] |
| SOTIF applicability | ISO 21448:2022 applies *(assumption)* to cooling-demand arbitration and obstruction sensing without E/E fault (icing, snow, leaves, debris, towing, high ambient, front-fascia damage) [Ref 10] | *(assumption)*; [Ref 10] |
| Security target | SEC P0 *(assumption)* under ISO/SAE 21434 and UN R155 [2025/5]; UN R156 01 series (in force 2026-06-04) for signed shutter calibration and per-approval RXSWIN [Ref 11, Ref 12] | *(assumption)*; [Ref 11, Ref 12] |
| Power envelope | 12 V nominal, ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity [Ref 14]; shutter actuator peak 8–15 A during obstruction stall *(illustrative)*, 12 W average active duty *(illustrative)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)* with actuator node standby <20 µA *(assumption)* [Ref 15] | [Ref 14, Ref 15], rest *(illustrative)* / *(assumption)* |
| Thermal / mechanical envelope | Front-fascia actuator -40 to +85 degC ambient *(illustrative)*; driver junction derate from 95 degC and cut-off at 110 degC *(illustrative)*; spring-return travel to full OPEN within 300 ms on power loss *(assumption)*; obstruction reversal within 200 ms of current-signature threshold crossing *(illustrative)* | *(illustrative)* / *(assumption)* |
| Timing envelope | CAN FD policy cycle 100 ms, LIN 19.2 kbit/s *(illustrative, normative 1–20 kbit/s [Ref 4, Ref 5])* with 50 ms actuator command slot and 150 ms responder frame timeout *(illustrative)*; crash/pedestrian open command over CAN FD E2E + discrete hardwired enable within 100 ms *(assumption)*; E2E command timeout 300 ms → fail-open | [Ref 4, Ref 5], rest *(illustrative)* / *(assumption)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-AGS` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Interface-triggered, not function-triggered.** Shutter motion itself is QM and slow; the crash/pedestrian veto is sourced from the `ZCU-FL` ASIL-B/D safety island and a discrete hardwired de-energise path to the actuator eFuse *(assumption)*, so FFI evidence at the shared zone boundary is mandatory [Ref 8, Ref 9]. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate (co-primary with G5).** `ZCU-FL` owns policy arbitration, local eFuse group, LIN commander, position feedback and diagnostic routing. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Client only.** `HPC-CENTRAL` / `ECU-PT-ECM` supply drive-mode, thermal-demand and signed OTA campaign context; signed calibration packages are distributed via `ECU-SY-UCM` and `ZCU-FL`, never executed autonomously in the actuator node *(assumption)*. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Limited.** No actuator redundancy is claimed; safe state is mechanical spring-return OPEN. Grill-blockage and thermal-derate diagnostics are mirrored to `ECU-PT-ECM`/`PCM` as raw evidence only, never as MIL/IUPR authority (D1 `G-03`). |
| **G5** | Certified supplier black box / persistent smart edge actuator → retain `EDGE-LOCAL` | **Governing gate (co-primary with G2).** Front-fascia shutter module is a sealed, supplier-calibrated LIN responder with documented HSI, torque/pinch curve and independent fail-open spring [Ref 16]; its NAD, LDF slot and calibration CRC are variant-generated and diagnosable. |

**Gate path:** `G2` + `G5` primary; `G1` interface-only FFI; `G3` command/OTA producer; `G4` raw-evidence mirroring only. Matches D4 `G-02` in [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19 and [04-body-comfort-lighting.md](../domains/04-body-comfort-lighting.md) §2.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-AGS` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Battery-electric: shutter primarily for battery/radiator thermal management and high-speed drag reduction; low engine-warm-up demand | 1 LIN shutter NAD + 1 front lower aero-flap NAD; higher cooling-demand priority; cabin heat-pump coordination via `ECU-EN-TSUP`; winter icing obstruction profile enabled |
| `VAR-PSUV-001` | ICE / mild-hybrid SUV: faster catalyst warm-up and elevated frontal area make closure benefit larger; higher debris/obstruction exposure | 2 LIN shutter/flap NADs or 1 CAN FD multi-flap edge node; warm-up closure permitted below 60 km/h *(illustrative)*; tow/temperature derate map active |
| `VAR-CVAN-001` | Commercial van: grille-open cooling margin prioritised, reduced closure duty, fleet serviceability emphasis | Shutter present but aero-flap optional; conservative thermal margins; 24 V option eFuse trip curve *(assumption)*; service `0x31` travel learn mandatory at EOL |

Authenticated NVM coding selects the variant and actuator topology with CRC and monotonic version; invalid CRC de-energises the shutter drive and reports `B2280-07` *(illustrative)* with the spring forcing OPEN.

---
