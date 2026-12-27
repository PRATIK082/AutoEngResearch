# ECU-EN-CTHERM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ctherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ctherm.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept and functional boundary

`ECU-EN-CTHERM` is the **cabin-side thermal authority** hosted on `ZCU-FL`. It closes the cabin comfort loop: it reads cabin/evaporator/coolant temperature sensors and HVAC panel requests, computes a cabin heat/cool demand and an airflow/defrost configuration, then issues (a) **PTC and coolant-heater stage commands** on its local LIN/power-driver channels and (b) **heat-pump mode and compressor-request commands** over CAN FD to `ECU-EN-HEAT` (`ZCU-FR`), which owns the refrigerant compressor inverter and expansion valves. `ECU-EN-TSUP` (`HPC-CENTRAL`) arbitrates cross-loop capacity and sends the PTC duty ceiling; `ECU-EN-COOLP` supplies coolant-flow plausibility; `ECU-EN-EFUSE` (`ZCU-FL`) gates the HV/LV heater feed. The hard-wired PTC contactor/cut-out path is local to the zone so that a stalled CAN FD bus or HPC partition cannot sustain a heater energisation.

**Naming reconciliation:** the master catalogue names this entry `Cabin Thermal / PTC Heater ECU` and the D6 derivation table assigns "Cabin PTC auxiliary heating and coolant heater stages"; this dossier uses the topic title `Cabin Thermal / Heat-Pump Control ECU` to cover both the PTC/coolant-heater actuation owned here and the heat-pump mode supervision coordinated with `ECU-EN-HEAT`. It deliberately does **not** assign the refrigerant compressor inverter to `ECU-EN-CTHERM`; see `## Reality Cross-Check`.

Four concrete software components are derived: `SWC-EN-CTH-PTC` (HVAC / heat-pump mode and refrigerant-loop coordination plus PTC staging), `SWC-EN-CTH-CEIL` (cabin comfort, airflow optimisation and ceiling enforcement), `SWC-EN-CTH-SAFE` (sensor plausibility, compressor/PTC protection and safe state) and `SWC-EN-CTH-DIAG` (Dem/UDS, configuration and diagnostics). The three thematic SWC clusters in the protocol brief map onto these four IDs, preserving the D6 catalogue SWC names.

```mermaid
flowchart TD
    DRV["Driver and HVAC panel"] -->|"target temp blower defrost"| CTH["ECU-EN-CTHERM on ZCU-FL"]
    SENS["Cabin evaporator coolant and PTC temp sensors"] -->|"LIN or analog ADC"| CTH
    TSUP["ECU-EN-TSUP thermal supervisor"] -->|"PTC duty ceiling SOME/IP via CAN FD"| CTH
    HEAT["ECU-EN-HEAT refrigerant compressor"] -->|"hp_mode_comp_rpm_pressure"| CTH
    COOLP["ECU-EN-COOLP pump and valve"] -->|"coolant_flow valve_pos"| CTH
    PWR["ECU-EN-PWR power mode"] -->|"power_mode shed_level"| CTH
    CTH -->|"hp_mode_req comp_rpm_limit"| HEAT
    CTH -->|"ptc_stage ptc_duty_ceiling"| EFUSE["ECU-EN-EFUSE and PTC power stage"]
    CTH -->|"blower_rpm flap_pos recirc"| ACT["LIN blower flap and coolant heater"]
    CTH -->|"hardwired cutout"| CUTOFF["Independent PTC contactor cutout"]
    CTH -->|"fault_event thermal_state"| DEM["Dem and UDS over CAN FD"]
    EFUSE -->|"ptc_i overcurrent_flag"| CTH
    DEM -->|"0x19 0x22 0x29 0x31"| TST["Diagnostic tester"]
```

### 1.2 Placement gate assessment G1–G5

| Gate | Criterion (from D6 domain charter) | Assessment for `ECU-EN-CTHERM` | Consequence |
|---|---|---|---|
| `G1` | Hard real-time local loop with fast FTTI on `EDGE-LOCAL` | **Not selected as G1 host.** PTC thermal runaway and overcurrent protection are local to `ZCU-FL` hardware cut-out, but the master catalogue allocates `ECU-EN-CTHERM` to `ZCU-FL` with ASIL-B *(illustrative)* and FTTI < 100 ms *(illustrative)*, i.e. a G2 local I/O loop. | Local analog comparator / smart-switch trip handles the < 20 ms *(illustrative)* hardwired cut-out; software ASIL-B loop must not be credited for G1 HV safety. |
| `G2` | Regional I/O and local switching on `ZCU-*` | **Primary gate.** PTC stage drivers, LIN blower/flap actuator, cabin sensor acquisition and hardwired cut-out are physically front-left. | Host on `ZCU-FL`; isolate ASIL-B partition and QM comfort partition. |
| `G3` | Cross-zone optimisation and external protocols on `HPC-CENTRAL` | **Consumer only.** Cross-loop arbitration lives in `ECU-EN-TSUP` on `HPC-CENTRAL`; `ECU-EN-CTHERM` subscribes to its ceiling. | Degraded mode must hold a locally stored safe ceiling when SOME/IP / CAN FD arbitration is absent. |
| `G4` | Independent safety supervision | **Interface only.** `ECU-SY-SAFE` and `ECU-PT-HV-JB` own hard-wired HV shutdown; `ECU-EN-CTHERM` requests cut-out and reports latched faults. | No safety-case credit for independent HV shutdown. |
| `G5` | Retained dedicated ECU to avoid recertification of a certified power stage | **Not triggered** for the control SWC; PTC power stage certification stays with the `ZCU-FL` hardware / eFuse module. | Software re-partitioning across zones requires re-verification of the heater drive interface. |

### 1.3 Host, SoC class, stack, power/thermal envelope and variants

| Attribute | Derivation | Status |
|---|---|---|
| Host | `ZCU-FL` (front-left zone controller), ASIL-B partition plus QM comfort partition *(illustrative partition split)* | Catalogue baseline |
| SoC class | `S32K3` class MCU with integrated ADC, LIN/CAN FD and local PTC gate-driver interface *(illustrative selection)* | Catalogue baseline |
| Stack | AUTOSAR CP (R24-11 / R23-11 class), CAN FD with E2E protection, LIN 2.x for blower/flap/sensors, UDS ISO 14229-1 over ISO 15765-2 DoCAN, Dem/FiM, E2E Transformer; SOME/IP+S2S gateway to `ECU-EN-TSUP` at ZCU boundary *(assumption)* | D6 stack baseline |
| Safety target | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* for PTC stuck-on / overtemperature reaction; hardware cut-out target < 20 ms *(illustrative)*; QM for pure comfort airflow | Pending OEM HARA |
| Power envelope | 12 V control supply per ISO 16750-2 code A operating range *(assumption)*; parked quiescent contribution < 0.1 W equivalent LV draw *(assumption)*; PTC heater load switched through `ECU-EN-EFUSE` rather than supplied through logic rail, staged at calibrated duty steps *(illustrative)* | *(assumption)* / *(illustrative)* |
| Thermal envelope | ECU operating temperature class selected from ISO 16750-4:2023 Table 1 code list for dashboard/HVAC-plenum mounting *(assumption)*; PTC overtemperature derate above calibrated coolant/case ceiling *(illustrative)*; cut-out on sensor plausibility failure or loss of coolant flow | *(assumption)* / *(illustrative)* |
| EMC | UN R10 06/07 series conducted and radiated immunity/emissions for zonal ECU and heater harness switching; switching-frequency spread / slew control to protect LIN and cabin sensors *(assumption)* | Public standard + *(assumption)* |
| `VAR-CEV-001` | Compact EV: heat-pump led cabin heating with small PTC assist stage; basic single-zone blower/flap *(assumption)* | Variant applicability |
| `VAR-PSUV-001` | Premium SUV: multi-zone airflow, larger PTC/coolant-heater stages, defrost boost and comfort recirculation map *(assumption)* | Variant applicability |
| `VAR-CVAN-001` | Commercial van: PTC enabled as primary cabin heater with basic heat-pump capability; cab-defrost priority and fleet service diagnostics *(assumption)* | D6 `REQ-EN-CFG-003` |

---
