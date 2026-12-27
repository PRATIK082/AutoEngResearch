# ECU-EN-COOLP Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-coolp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-coolp.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept and local coolant loop closure

`ECU-EN-COOLP` is the **zonal coolant actuator and local flow-closure authority**, instantiated on `ZCU-FR` (front power electronics / chiller branch) and `ZCU-RR` (rear battery / charger branch) as calibrated variants. It receives a flow or thermal demand from `ECU-EN-TSUP` (`HPC-CENTRAL`) over CAN FD / SOME/IP+S2S, but **closes the pump-speed / valve-position / flow-sensor loop locally** so that hydraulic regulation, stall detection and safe fallback never depend on HPC availability.

The local loop closure is: commanded pump PWM duty or LIN speed setpoint → electric centrifugal pump delivers glycol-water flow → multi-way valve (`valve_pos`) routes flow through the requested branch → Hall-effect or differential-pressure flow sensor plus inlet/outlet NTC temperatures measure achieved flow `coolant_flow` and `ΔT` → `SWC-EN-COOLP-FLOW` estimates flow plausibility and detects stall, air-lock, cavitation or blocked valve → `SWC-EN-COOLP-PWM` and `SWC-EN-COOLP-VALVE` trim duty and valve end-stop within local FTTI. Public electric coolant pump documentation confirms 12 V PWM or LIN speed control with integrated diagnostics at 1200 L/h / 1.7 bar and 1000 L/h / 0.94 bar in representative production pumps, and public HIL thermal-management work combines PWM pump drive, Hall-effect flow sensing and NTC coolant temperature measurement in a closed-loop test rig ([public electric coolant pump datasheet](https://www.bosch-ibusiness.com/en-2/products/product-categories/auxiliary-pumps-and-valves/pde-039202500h/pde-039202500h.pdf), accessed 2026-12-26; [public HIL closed-loop TMS study](https://www.mdpi.com/2076-3417/16/21/10892), accessed 2026-12-26). The D6 web evidence reports **2.5 L/min** as a balanced battery-loop operating point in a published flow study (study-specific, not universal), which informs the calibration envelope rather than a normative requirement ([D6 web evidence](../web-evidence/06-energy-charging-thermal.md), accessed 2026-12-26).

Four software components are derived: `SWC-EN-COOLP-PWM` (pump speed regulation and motor protection), `SWC-EN-COOLP-VALVE` (multi-way valve positioning and end-stop learning), `SWC-EN-COOLP-FLOW` (local flow closure, estimator and plausibility), `SWC-EN-COOLP-DIAG` (Dem/UDS, authentication and configuration).

```mermaid
flowchart TD
    TSUP["ECU-EN-TSUP thermal supervisor"] -->|"flow_req valve_req SOME/IP via CAN FD"| COOLP["ECU-EN-COOLP on ZCU-FR or ZCU-RR"]
    BTH["ECU-EN-BTHERM battery loop"] -->|"battery_cooling_demand"| COOLP
    CTH["ECU-EN-CTHERM cabin loop"] -->|"cabin_heat_req"| COOLP
    PWR["ECU-EN-PWR power_mode"] -->|"shed_level"| COOLP
    COOLP -->|"PWM or LIN pump_speed_cmd"| PUMP["12 V electric coolant pump"]
    COOLP -->|"LIN or PWM valve_cmd"| VALVE["Multi-way proportional or 3-way coolant valve"]
    PUMP -->|"hydraulic flow"| LOOP["Closed coolant loop: battery chiller radiator power electronics"]
    VALVE -->|"branch routing"| LOOP
    LOOP -->|"coolant_flow inlet_t outlet_t"| SENS["Hall or differential-pressure flow sensor and NTC pair"]
    SENS -->|"analog ADC or LIN"| COOLP
    EFUSE["ECU-EN-EFUSE zone feed"] -->|"pump_i trip_flag"| COOLP
    COOLP -->|"coolant_flow pump_rpm valve_pos pump_stall"| TSUP
    COOLP -->|"fault_event DTC"| DEM["Dem and UDS over CAN FD"]
    DEM -->|"0x19 0x22 0x27 0x29 0x31"| TST["Diagnostic tester"]
```

### 1.2 Local loop closure topology and fallback hierarchy

| Layer | Authority | Inputs | Outputs | On loss of upper layer |
|---|---|---|---|---|
| L1 — Hydraulic conservative fallback | Zone hardware / actuator electronics | Supply in range, valve end-stop teaching stored in NvM | Safe default valve position, reduced pump duty *(illustrative)* | Hardware watchdog forces defined safe duty |
| L2 — Local flow closure (`ECU-EN-COOLP`) | `SWC-EN-COOLP-FLOW`, `SWC-EN-COOLP-PWM`, `SWC-EN-COOLP-VALVE` | Local flow sensor, inlet/outlet NTC, pump current | Regulated `pump_rpm`, `valve_pos`, `pump_stall` | Continues closed-loop regulation on last valid local demand |
| L3 — Cross-loop arbitration (`ECU-EN-TSUP`) | `HPC-CENTRAL`, SOME/IP + CAN FD | Battery, cabin, power-electronics thermal demands | `flow_req`, `valve_req`, `loop_priority` | L2 holds last valid demand with conservative ceiling *(assumption)* |
| L4 — Independent thermal safety | `ECU-EN-BTHERM`, `ECU-PT-BMS`, `ECU-SY-SAFE` | Cell temperature, rise rate, coolant leak | Derate / HV shutdown request | G1/G4 safety independent of `ECU-EN-COOLP` |

**Loop-closure invariant:** the flow estimator shall not accept a commanded `pump_rpm` as proof of flow; `coolant_flow` must be corroborated by sensor measurement and `ΔT` plausibility before `ECU-EN-TSUP` is told flow is available. A blocked valve or air-lock presenting high pump RPM with near-zero flow shall trip `DTC-EN-COOLP-03` within FTTI < 100 ms *(illustrative)*.

### 1.3 Placement gate assessment G1–G5

| Gate | Criterion (from D6 domain charter) | Assessment for `ECU-EN-COOLP` | Consequence |
|---|---|---|---|
| `G1` | Hard real-time local loop with fast FTTI on `EDGE-LOCAL` | **Shared with `ECU-EN-BTHERM`.** Battery thermal-runaway mitigation and coolant-flow-loss detection are G1/G4 responsibilities of `ECU-EN-BTHERM`; `ECU-EN-COOLP` executes local actuator closure at G2. | `ECU-EN-COOLP` must not be credited as the independent thermal safety supervisor. |
| `G2` | Regional I/O and local switching on `ZCU-*` | **Primary gate.** PWM/LIN pump and valve drivers, flow sensor ADC and local eFuse feed are physically front-right / rear-right. | Local closed-loop closure on `ZCU-FR` / `ZCU-RR`, ASIL-B partition *(illustrative)*. |
| `G3` | Cross-zone optimisation and external protocols on `HPC-CENTRAL` | **Consumer plus local fallback.** `ECU-EN-TSUP` arbitrates multi-loop demand; `ECU-EN-COOLP` translates it to local pump/valve setpoints. | Hold last valid demand with conservative ceiling when SOME/IP/CAN FD arbitration is absent. |
| `G4` | Independent safety supervision | **Interface.** `ECU-SY-SAFE`, `ECU-PT-HV-JB` and `ECU-EN-BTHERM` own independent shutdown and runaway mitigation. | Flow-loss DTC is reported upward; no safety-case credit for independent trip. |
| `G5` | Retained dedicated ECU to avoid recertification | **Not triggered.** Actuator drivers are integrated into the zone hardware; pump/valve electronics remain supplier-certified components. | Re-partitioning requires re-verification of PWM/LIN actuator interface and end-stop learning. |

### 1.4 Host, SoC class, stack, power/thermal envelope and variants

| Attribute | Derivation | Status |
|---|---|---|
| Host | `ZCU-FR` and `ZCU-RR` instances; ASIL-B local-flow partition plus QM diagnostics/comfort partition *(illustrative split)* | Catalogue baseline |
| SoC class | S32K3 class MCU with PWM, LIN 2.x, ADC and Hall/differential-pressure sensor interface *(illustrative selection)* | Catalogue baseline |
| Stack | AUTOSAR CP (R24-11 / R26-11 class), CAN FD with E2E, LIN 2.x to pump/valve actuators, PWM high-side pump drive, SOME/IP+S2S gateway to `ECU-EN-TSUP`, UDS ISO 14229-1 over DoCAN, Dem/FiM | D6 stack baseline |
| Safety target | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* for pump stall / flow-loss detection and safe valve default; QM for pure comfort routing | Pending OEM HARA |
| Power envelope | 12 V pump supply via `ECU-EN-EFUSE`; representative 12 V pump classes ≤ 200 W *(sourced from public pump datasheet range)*; ISO 16750-2:2023 code A 6–16 V and 18 V / 60 min overvoltage *(sourced)*; ECU quiescent contribution *(assumption)* | Public source + *(assumption)* |
| Thermal envelope | ISO 16750-4:2023 climatic code selected for pump-bay / underbody mounting *(assumption)*; coolant temperature range governed by glycol-water mixture and radiator/chiller design *(assumption)* | *(assumption)* |
| EMC | UN R10 07 series (EUR-Lex 2026/2583) conducted/radiated immunity and emissions with PWM pump switching active during charging and standby | Public standard + *(assumption)* |
| `VAR-CEV-001` | Compact EV: single battery/chiller pump, 3-way valve, 2 shed groups, reduced flow ceiling *(assumption)* | Variant applicability |
| `VAR-PSUV-001` | Premium SUV: dual pumps (`ZCU-FR` + `ZCU-RR`), multi-way proportional valve, higher flow ceiling and redundant flow sensing *(assumption)* | Variant applicability |
| `VAR-CVAN-001` | Commercial van: higher continuous pump duty for cab + battery cooling, service-oriented valve teaching routine *(assumption)* | D6 `REQ-EN-CFG-003` |

---
