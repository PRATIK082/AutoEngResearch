# ECU-EN-TSUP Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-tsup.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-tsup.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept and functional boundary

`ECU-EN-TSUP` is the **cross-loop thermal arbitration vECU** on `HPC-CENTRAL`. It does not directly drive pumps, valves, compressors or PTC stages; it gathers thermal demands and capacity limits from `ECU-EN-BTHERM` (battery loop), `ECU-EN-HEAT` (refrigerant compressor and expansion valves), `ECU-EN-CTHERM` (cabin PTC and airflow), `ECU-EN-COOLP` (pump/valve actuator closure), `ECU-EN-OBC` / `ECU-EN-V2L` (charging and export heat), `ECU-PT-MCU` / `ECU-PT-EAXLE` (power electronics) and `ECU-EN-SOLAR`, computes a deterministic loop priority and capacity allocation, and broadcasts `loop_priority`, `ptc_duty_ceiling`, `comp_rpm_limit`, `flow_req` and `derate_ceiling` over SOME/IP and CAN FD (with zonal S2S translation).

Production integrated thermal management couples a refrigerant loop (electric compressor, expansion valves, chiller, water-cooled condenser) with one or more coolant loops via multi-port valves; published work describes a 14-way valve selecting flow direction and rate between battery, motor/inverter and cabin loops, an R290 heat-pump prototype with ≈11 kW cooling / ≈16 kW heating at investigated conditions, CO2 heat-pump optimization improving COP by up to 10% with coordinated valve/compressor control, and 1.5 / 2.5 / 3.5 L/min battery-loop flow comparisons with 2.5 L/min as a balanced point ([D6 web evidence](../web-evidence/06-energy-charging-thermal.md), accessed 2026-12-26). This supports a central arbitration function, **but the priority order battery > HV electronics > cabin > solar and the 65 °C coolant derate point are mode-, refrigerant- and cell-chemistry-dependent** (*G-D6-07*). Therefore `ECU-EN-TSUP` consumes explicit demand/capacity inputs and publishes ceilings; it never hard-codes a universal priority without calibration, and zonal actuators retain local fallback when SOME/IP arbitration is unavailable.

Four software components are derived: `SWC-EN-TSUP-ARB` (demand aggregation and deterministic priority arbitration), `SWC-EN-TSUP-CAP` (capacity and COP estimation with sensor plausibility), `SWC-EN-TSUP-DERATE` (ceiling computation, hysteresis and derate broadcast), `SWC-EN-TSUP-DIAG` (Dem/UDS, authentication and calibration CRC).

```mermaid
flowchart TD
    BTH["ECU-EN-BTHERM battery demand and cell_t_max"] -->|"SOME/IP and CAN FD"| ARB["ECU-EN-TSUP ARB on HPC-CENTRAL"]
    CTH["ECU-EN-CTHERM cabin heat and cool demand"] -->|"SOME/IP via gateway"| ARB
    HEAT["ECU-EN-HEAT compressor and refrigerant state"] -->|"SOME/IP"| CAP["SWC-EN-TSUP-CAP"]
    COOLP["ECU-EN-COOLP flow and valve state"] -->|"CAN FD"| CAP
    PWR["ECU-EN-PWR power_mode shed_level"] -->|"SOME/IP"| ARB
    OBC["ECU-EN-OBC and ECU-EN-V2L charge export heat"] -->|"CAN FD"| CAP
    SOL["ECU-EN-SOLAR roof PV availability"] -->|"CAN FD"| ARB
    ARB --> CAP
    CAP --> DER["SWC-EN-TSUP-DERATE ceilings and hysteresis"]
    DER -->|"loop_priority ptc_duty_ceiling flow_req"| CTH
    DER -->|"comp_rpm_limit valve_req"| HEAT
    DER -->|"pump_speed_target valve_target"| COOLP
    DER -->|"capacity_derate_status"| HMI["Driver HMI via ECU-IF-ICU"]
    DER --> DIAG["SWC-EN-TSUP-DIAG"]
    DIAG -->|"UDS 0x19 0x22 0x27 0x29 0x31 over DoIP"| TST["Diagnostic tester"]
    SAFE["ECU-SY-SAFE and ECU-PT-BMS independent G1 G4 thermal trip"] -.->|"independent hardwired and CAN FD safety path"| BTH
```

### 1.2 Placement gate assessment G1–G5

| Gate | Criterion (from D6 domain charter) | Assessment for `ECU-EN-TSUP` | Consequence |
|---|---|---|---|
| `G1` | Hard real-time local loop with fast FTTI on `EDGE-LOCAL` | **Not G1.** Cross-loop optimization is slower than the battery thermal-runaway and HV electrical-safety loops owned by `ECU-EN-BTHERM` / `ECU-PT-BMS` / `ECU-SY-SAFE`. | `ECU-EN-TSUP` ceilings are advisories to G1/G4 safety, never replacements for independent trips. |
| `G2` | Regional I/O and local switching on `ZCU-*` | **Actuator boundary only.** `ECU-EN-COOLP`, `ECU-EN-CTHERM`, `ECU-EN-HEAT` close local actuator loops on the zones. | Zones must hold last valid local demand with conservative ceiling if `ECU-EN-TSUP` disappears. |
| `G3` | Cross-zone optimisation and external protocols on `HPC-CENTRAL` | **Primary gate.** Capacity estimation, refrigerant/coolant mode arbitration, SOME/IP service orchestration and HPC-based calibration live here. | ASIL-B *(illustrative)* HPC partition, E2E-protected CAN FD/S2S output, DoIP diagnostics. |
| `G4` | Independent safety supervision | **Interface.** `ECU-SY-SAFE`, `ECU-PT-HV-JB` and `ECU-PT-BMS` enforce HV shutdown and independent thermal safety. | No safety-case credit for independent de-energization or runaway mitigation. |
| `G5` | Retained dedicated ECU to avoid recertification | **Not triggered.** Arbitration is a virtual ECU; recertification follows UN R156 SUMS software-change process. | Calibration OTA requires RXSWIN and vehicle-level thermal validation. |

### 1.3 Host, SoC class, stack, power/thermal envelope and variants

| Attribute | Derivation | Status |
|---|---|---|
| Host | `HPC-CENTRAL`, isolated ASIL-B / QM partition *(illustrative split)* | Catalogue baseline |
| SoC class | HPC application partition with gPTS/gPTP timebase and SOME/IP middleware *(illustrative selection)* | Catalogue baseline |
| Stack | AUTOSAR AP (SOME/IP, Some/IP-SD), SOME/IP-to-CAN FD S2S gateway with E2E protection, CAN FD for zone feedback, ISO 14229-1:2026 UDS over ISO 13400 DoIP, Dem/FiM, gPTP timebase *(assumption)* | D6 stack baseline |
| Safety target | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* for arbitration and derate broadcast; ISO 26262 safety goal limited to E/E malfunction causing inconsistent thermal capacity allocation; ISO 21448:2022 applies only where automated predictive thermal control uses perception/estimation with insufficient specification | Pending OEM HARA |
| Power / thermal envelope | HPC partition power budget *(assumption)*; no direct HV actuator drive; cooled by HPC cooling loop | *(assumption)* |
| EMC | UN R10 07 series (EUR-Lex 2026/2583) with charging and heat-pump modes active | Public standard + *(assumption)* |
| `VAR-CEV-001` | Compact EV: single battery/cabin priority table, reduced PTC and compressor ceilings *(assumption)* | Variant applicability |
| `VAR-PSUV-001` | Premium SUV: multi-zone cabin, larger heat-pump and PTC capacity, fast-charge preconditioning priority *(assumption)* | Variant applicability |
| `VAR-CVAN-001` | Commercial van: sustained high-load motor/inverter cooling priority and cab-defrost boost *(assumption)* | D6 `REQ-EN-CFG-003` |

---
