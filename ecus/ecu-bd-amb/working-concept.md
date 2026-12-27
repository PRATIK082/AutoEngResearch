# ECU-BD-AMB Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-amb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-amb.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-AMB` is the **cabin ambient lighting function**: it coordinates RGB light-guide strips, door and dashboard accent zones, theme selection and drive-mode synchronisation over LIN. It is a **logical QM ECU function hosted in `ZCU-FL`**, with persistent LIN RGB LED driver nodes that execute colour mixing and constant-current actuation *[Ref 3, Ref 13]*. Because the function is quality-managed rather than safety-critical, its architectural duty is **freedom from interference (FFI)** with ASIL B partitions sharing the same `ZCU-FL` MCU, power and LIN resources, plus local overcurrent/thermal protection of LED strips. It never commands exterior lighting, restraint systems or driver-visible safety tell-tales.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | `ECU-BD-AMB`, Ambient Lighting Controller, `WEB-B`, `ZCU-FL`, `S32K3`, `LIN`, `QM`, `ZCU` | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; [D4 domain](../domains/04-body-comfort-lighting.md) §6 |
| Host / SoC class | `ZCU-FL` zonal MCU; catalogue `S32K3`-class MCU plus LIN RGB LED driver nodes with constant-current channels *(illustrative selection)* | Catalogue SoC class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11: RTE/VFB, Com/PduR/LinIf, LIN 2.2A / ISO 17987 commander with checksum + counter, Dem/FiM/Dcm/NvM/WdgM, UDSonLIN *[Ref 4, Ref 5, Ref 7, Ref 8]* | Standard-based |
| Safety target | **QM** *(catalogue)*; no ISO 26262 safety goal derived at ECU level, but QM-to-ASIL FFI, watchdog supervision and hardware eFuse/overtemperature cut-off required at the shared zone boundary *(assumption)*; ISO 21448:2022 SOTIF not applicable to non-safety interior accent lighting | [Ref 6, Ref 12], web-evidence G-02 |
| Power envelope | 12 V nominal, ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity *[Ref 9]*; full ambient strip set 18 W peak *(illustrative)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)*, RGB driver standby <10 µA *[Ref 10]* | [Ref 9, Ref 10], rest *(illustrative)* |
| Thermal envelope | LED strip ambient -30 to 85 degC; RGB driver junction up to 110 degC with derate from 95 degC and cut at 110 degC *(illustrative)* | *(illustrative)* |
| Timing envelope | LIN 19.2 kbit/s *(illustrative)*, 50 ms theme command slot, 150 ms frame timeout, 20 ms fade tick; colour resolution 16,383 colours and 1,023 intensity levels *(sourced public ambient-lighting reference design)* *[Ref 13]*; wake qualification 10 ms, sleep delay 2–5 s *(assumption)* | [Ref 13], rest *(illustrative)* / *(assumption)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-AMB` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Not applicable.** QM function with no safety FTTI; only hardware thermal/overcurrent cut-off at the LED node *(assumption)*. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate.** Cabin LIN channel, eFuse group, theme NVM and diagnostic gateway reside in `ZCU-FL`. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Client only.** Drive-mode selection, user HMI and signed OTA campaign run on `HPC-CENTRAL` / `ECU-IF-CDC`; the ECU consumes themed commands. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Limited.** No failover required for comfort; peer `ECU-BD-IL` shares interior luminance policy and load-shed arbitration only *(assumption)*. |
| **G5** | Certified supplier black box → retain `EDGE-LOCAL` | **Not used.** LIN RGB driver node is an intelligent actuator with documented HSI and hardware safe state. |

**Gate path:** `G2` primary; `G3` command producer; `G4` comfort-only shed coordination; `G1`/`G5` unused. Matches canonical `G2` in [D4 domain](../domains/04-body-comfort-lighting.md) §6.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-AMB` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Dashboard and front-door accent strips only; drive-mode theme sync | 4 LIN RGB nodes; reduced channel count; welcome fade enabled |
| `VAR-PSUV-001` | Full cabin perimeter, rear-door and footwell RGB zones, multi-theme profiles | 8 LIN RGB nodes; 16,383-colour mixing; drive-mode and door-ajar coordination *(assumption: door-ajar dim only)* |
| `VAR-CVAN-001` | Dashboard accent only; reinforced thermal duty for 24 V option | 24 V eFuse trip curve; theme count reduced; welcome fade disabled |

Variant coding is authenticated NVM with CRC and monotonic version; invalid CRC disables ambient outputs and reports `B2219-09` *(illustrative)*.

---
