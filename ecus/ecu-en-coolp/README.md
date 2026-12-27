# ECU-EN-COOLP ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-coolp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-coolp.md).

# ECU-EN-COOLP — Coolant Pump / Valve Actuator ECU: Per-ECU V-Model Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Canonical ID:** `ECU-EN-COOLP` · **Canonical name:** `Coolant Pump / Valve Actuator ECU` · **Domain:** D6 Energy, Charging & Thermal  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Status:** Working derivation aligned to [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) and [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 domain V-Model](../domains/06-energy-charging-thermal.md) · [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) · [Vehicle variants](../../01b-vehicle-variants/README.md) · [Domain handbook](../README.md)

**Calibration rule:** every ASIL, FTTI, flow, pressure, PWM duty, temperature and threshold value not quoted verbatim from a cited public source is marked *(illustrative)* or *(assumption)*. Spec Kit and `spec-kit-v-model` are toolchain references in plain code only; no local-only paths are linked.

---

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

## 2. Use Cases (>=6)

| ID | Use case | Trigger and preconditions | Primary ECU / SWC participants | Expected outcome | Trace |
|---|---|---|---|---|---|
| `UC-EN-COOLP-01` | Battery fast-charge cooling loop closure | `ECU-EN-TSUP` requests battery-loop flow, 3-way valve routes to chiller | `SWC-EN-COOLP-FLOW`, `SWC-EN-COOLP-PWM`, `SWC-EN-COOLP-VALVE`, `ECU-EN-BTHERM` | Local closed loop reaches requested flow *(illustrative calibration near 2.5 L/min)*; `coolant_flow` and `ΔT` reported to supervisor | `UC-EN-011`, `REQ-EN-COOLP-FUN-01` |
| `UC-EN-COOLP-02` | Multi-loop valve contention | Simultaneous battery heating and cabin cooling requests | `ECU-EN-TSUP`, `SWC-EN-COOLP-VALVE`, `SWC-EN-COOLP-FLOW` | Valve moves to arbitrated position with end-stop supervision; local fallback holds safe position if arbitration is lost | `G-D6-07`, `REQ-EN-COOLP-FUN-02` |
| `UC-EN-COOLP-03` | Pump stall / air-lock / blocked valve | Commanded pump RPM high but measured flow near zero, pump current anomaly | `SWC-EN-COOLP-FLOW`, `SWC-EN-COOLP-PWM`, `SWC-EN-COOLP-DIAG` | Pump duty zeroed, valve to safe default, `pump_stall` and DTC with freeze frame within FTTI | `REQ-EN-COOLP-SAF-01`, `REQ-EN-COOLP-DIA-01` |
| `UC-EN-COOLP-04` | Loss of `ECU-EN-TSUP` arbitration during drive | CAN FD E2E error or HPC partition timeout | `SWC-EN-COOLP-FLOW`, `SWC-EN-COOLP-PWM` | Local loop continues closed-loop regulation on last valid flow demand with conservative ceiling; supervisor loss DTC | `REQ-EN-COOLP-SAF-02`, `REQ-EN-COOLP-IF-01` |
| `UC-EN-COOLP-05` | Parked thermal soak and load shedding | IG_OFF, `ECU-EN-PWR` shed level active, low `lv_soc` | `ECU-EN-PWR`, `ECU-EN-EFUSE`, `SWC-EN-COOLP-DIAG`, `SWC-EN-COOLP-PWM` | Pump duty capped or deferred per shed table; battery protection demand overrides comfort shed | `UC-EN-009`, `REQ-EN-COOLP-CFG-02` |
| `UC-EN-COOLP-06` | Workshop pump/valve actuation and end-stop learning | Extended session with `0x29` Authentication passed | `SWC-EN-COOLP-DIAG`, `SWC-EN-COOLP-VALVE`, `SWC-EN-COOLP-PWM` | `0x31` RoutineControl executes bounded pump sweep and valve end-stop check with NvM teaching under safety interlocks | `REQ-EN-COOLP-DIA-02`, `REQ-EN-COOLP-SEC-02` |
| `UC-EN-COOLP-07` | Coolant leak / sensor plausibility degradation | Flow sensor drift, open/short NTC, discrepancy between flow estimate and `ΔT` | `SWC-EN-COOLP-FLOW`, `ECU-EN-BTHERM`, `SWC-EN-COOLP-DIAG` | Derate pump demand, report plausibility DTC and safe-state request to `ECU-EN-BTHERM`; no blind reliance on degraded sensor | `REQ-EN-COOLP-SAF-03`, `REQ-EN-COOLP-DIA-01` |

---

## 3. Mandatory Requirement Catalogue (All 8 Types, 26 Rows)

Canonical trace IDs cite the D6 domain derivation (`../domains/06-energy-charging-thermal.md`) and [D6 web evidence](../web-evidence/06-energy-charging-thermal.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-COOLP-FUN-01` | SYS.1 / SWE.1 | The ECU shall close the local hydraulic loop by regulating pump PWM/LIN speed and multi-way valve position against measured `coolant_flow` and inlet/outlet temperatures, and report achieved flow to `ECU-EN-TSUP`. | Local closed-loop hydraulic regulation independent of HPC latency | ASIL-B *(illustrative)* / P0 | `REQ-EN-FUN-003`, [HIL closed-loop TMS study](https://www.mdpi.com/2076-3417/16/21/10892) accessed 2026-12-26 | HIL flow-step response (`STP-EN-COOLP-SYS2`) | `SCN-EN-COOLP-01` |
| `REQ-EN-COOLP-FUN-02` | SYS.2 / SWE.1 | On multi-loop valve contention, the ECU shall execute the arbitrated `valve_req` with end-stop supervision and hold a locally stored safe valve position when `ECU-EN-TSUP` demand is absent or conflicting. | Avoid unintended branch isolation | ASIL-B *(illustrative)* / P1 | `G-D6-07` in D6 web evidence; `ECU-EN-TSUP` | HIL valve contention (`STP-EN-COOLP-SYS2`) | `SCN-EN-COOLP-02`, `SCN-EN-COOLP-04` |
| `REQ-EN-COOLP-FUN-03` | SWE.1 / SWE.3 | The ECU shall detect pump stall, air-lock, blocked valve and cavitation by corroborating commanded pump duty, motor current, measured `coolant_flow` and `ΔT` plausibility. | Prevent silent cooling loss | ASIL-B *(illustrative)* / P0 | [Public pump diagnostic capability](https://www.bosch-ibusiness.com/en-2/products/product-categories/auxiliary-pumps-and-valves/pde-039202500h/pde-039202500h.pdf) accessed 2026-12-26; `REQ-EN-DIA-001` | Bench hydraulic fault matrix (`STP-EN-COOLP-HWE`) | `SCN-EN-COOLP-03`, `SCN-EN-COOLP-07` |
| `REQ-EN-COOLP-FUN-04` | SWE.1 / SWE.3 | Valve end-stop learning and pump flow-map adaptation shall be bounded, CRC-protected in NvM and blocked unless `0x29` Authentication and safe interlocks pass. | Service learning without unsafe calibration drift | QM / ASIL-B *(illustrative)* / P2 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) accessed 2026-12-26; `REQ-EN-DIA-002` | Routine negative/positive test (`ITP-EN-COOLP-SWE2`) | `SCN-EN-COOLP-06` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-COOLP-PER-01` | SYS.2 / SWE.2 | Local flow-closure task shall run at 10 ms *(illustrative)* with WCET <= 2 ms *(illustrative)*; valve-position supervision shall run at 20 ms *(illustrative)*. | Deterministic local hydraulic control | ASIL-B *(illustrative)* / P0 | D6 derivation row `ECU-EN-COOLP` | Task-trace WCET (`ITP-EN-COOLP-SWE2`) | `SCN-EN-COOLP-01`, `SCN-EN-COOLP-03` |
| `REQ-EN-COOLP-PER-02` | SYS.2 / HWE | Detection of pump stall or flow loss and transition to safe valve/pump state shall complete within FTTI < 100 ms *(illustrative)*; independent battery-loop thermal trip remains with `ECU-EN-BTHERM` at G1. | Prevent sustained cooling loss under battery load | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* / P0 | D6 derivation row `ECU-EN-COOLP`; `ECU-EN-BTHERM` | HIL stall-injection timing (`STP-EN-COOLP-SYS2`) | `SCN-EN-COOLP-03` |
| `REQ-EN-COOLP-PER-03` | SWE.1 / SWE.2 | CAN FD `flow_req` and `valve_req` shall be E2E-checked before control use; missing or corrupted frames shall trigger local fallback demand within 3 consecutive cycles *(illustrative)*. | Detect stale or corrupted arbitration | ASIL-B *(illustrative)* / P1 | [AUTOSAR E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E CRC/counter injection (`UTP-EN-COOLP-SWE3`) | `SCN-EN-COOLP-02`, `SCN-EN-COOLP-04` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-COOLP-SAF-01` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent loss of required coolant flow to battery or power electronics due to E/E actuator malfunction; safe state = pump duty zeroed, valve to calibrated safe default, flow-loss DTC and `coolant_flow_valid = FALSE` broadcast. | E/E malfunction contributing to thermal hazard | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) accessed 2026-12-26; `REQ-EN-SAF-002` | FTA/FMEA + HIL stall/blocked-valve injection (`ATP-EN-COOLP-SYS1`, `STP-EN-COOLP-SYS2`) | `SCN-EN-COOLP-03` |
| `REQ-EN-COOLP-SAF-02` | SYS.2 / SWE.1 | On loss of `ECU-EN-TSUP` arbitration, the ECU shall hold the last validated local flow demand under a calibrated conservative ceiling *(assumption)* and shall treat a degraded flow sensor as invalid rather than commanding full pump speed blindly. | Fail-operational local loop closure | ASIL-B *(illustrative)* / P0 | `REQ-EN-SAF-004`, `ECU-EN-TSUP`, `ECU-EN-BTHERM` | SIL arbitration-loss and sensor-degradation test (`UTP-EN-COOLP-SWE3`) | `SCN-EN-COOLP-04`, `SCN-EN-COOLP-07` |
| `REQ-EN-COOLP-SAF-03` | SWE.1 / SWE.3 | Sensor plausibility shall cross-check flow against pump duty/current and inlet-outlet `ΔT`; disagreeing or out-of-range values shall set `coolant_flow_valid = FALSE`, derate pump demand and report to `ECU-EN-BTHERM`. | Prevent false-positive flow evidence | ASIL-B *(illustrative)* / P1 | `REQ-EN-SAF-002`, `ECU-EN-BTHERM` | SIL plausibility boundary test (`UTP-EN-COOLP-SWE3`) | `SCN-EN-COOLP-07` |
| `REQ-EN-COOLP-SAF-04` | SWE.1 / SWE.2 | Freedom from interference shall separate ASIL-B flow-closure runnables from QM comfort/teaching runnables via OS-Application, timing and memory protection; SEooC-FFI assumptions for LIN/PWM pump and valve electronics shall be documented. | QM-to-ASIL interference prevention | ASIL-B *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26; [AUTOSAR Functional Safety Measures](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf) accessed 2026-12-26 | Partition violation test (`ITP-EN-COOLP-SWE2`) | `SCN-EN-COOLP-01`, `SCN-EN-COOLP-03` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-COOLP-SEC-01` | SYS.2 / SWE.1 | CAN FD `flow_req`, `valve_req` and `shed_level` shall be authenticity-protected by SecOC or E2E as allocated at the zone gateway; unauthenticated pump-on or valve commands shall be ignored and logged. | Prevent spoofed valve isolation or pump denial | SEC / ASIL-B *(illustrative)* / P1 | `REQ-EN-SEC-003`, [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 | Fuzzing and spoof negative test (`ITP-EN-COOLP-SWE2`) | `SCN-EN-COOLP-02`, `SCN-EN-COOLP-04` |
| `REQ-EN-COOLP-SEC-02` | SWE.1 / SWE.2 | `0x31` pump/valve actuation and end-stop learning `0x2E` writes shall require UDS `0x29` Authentication with HSM-backed challenge-response in extended session; `0x27` SecurityAccess shall not be the sole gate for safety-relevant actuator routines *(ISO 14229-1:2026)*. | Diagnostic privilege boundary | SEC / P1 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) accessed 2026-12-26 | Negative diagnostic auth test (`ITP-EN-COOLP-SWE2`) | `SCN-EN-COOLP-06` |
| `REQ-EN-COOLP-SEC-03` | SWE.2 / SWE.4 | Pump flow maps, valve end-stop teaching and variant coding shall be stored with CRC and monotonic version; UN R156 01 series A/B OTA rollback shall revert to the last authenticated flow map and safe valve default. | UN R155/R156 SUMS and anti-downgrade | SEC / P1 | `REQ-EN-CFG-004`, `REQ-EN-SEC-004` | Corrupted-map and OTA rollback test (`UTP-EN-COOLP-SWE4`) | `SCN-EN-COOLP-05`, `SCN-EN-COOLP-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-COOLP-DIA-01` | SWE.1 / SWE.3 | Fault events shall be reported to AUTOSAR Dem with debounce and freeze frame (`pump_rpm`, `pump_i`, `valve_pos`, `coolant_flow`, `inlet_t`, `outlet_t`) readable via UDS `0x19`. | Field diagnosability and safety evidence | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-DIA-001`, [AUTOSAR Dem](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26 | UDS `0x19` bench test (`ITP-EN-COOLP-SWE2`) | `SCN-EN-COOLP-03`, `SCN-EN-COOLP-07` |
| `REQ-EN-COOLP-DIA-02` | SWE.1 / SWE.2 | `0x22` DID readout shall expose `pump_rpm`, `pump_i`, `pump_duty`, `valve_pos`, `coolant_flow`, `coolant_flow_valid`, `inlet_t`, `outlet_t` and `variant_code`; `0x31` shall support bounded pump-sweep and valve end-stop checks with safety interlocks. | Workshop and end-of-line validation | QM / P2 | `REQ-EN-DIA-002`; D6 derivation row `ECU-EN-COOLP` | DID/RID conformance (`STP-EN-COOLP-SYS2`) | `SCN-EN-COOLP-06` |
| `REQ-EN-COOLP-DIA-03` | SWE.1 / SWE.3 | Diagnostic routines shall never bypass `SWC-EN-COOLP-FLOW` plausibility or stall protection; an actuation request with invalid plausibility shall return negative response and latch a diagnostic event without storing secrets. | Protect diagnostic path from becoming a safety bypass | SEC / ASIL-B *(illustrative)* / P0 | `REQ-EN-DIA-001`, `REQ-EN-COOLP-SEC-02` | Routine interlock negative test (`UTP-EN-COOLP-SWE3`) | `SCN-EN-COOLP-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-COOLP-CFG-01` | DOM / SYS.2 | `VAR-CEV-001` shall configure one pump plus 3-way valve; `VAR-PSUV-001` shall configure dual pumps plus multi-way proportional valve; `VAR-CVAN-001` shall configure high-duty continuous pump and service learning *(assumption)*. | Platform and thermal-architecture differentiation | QM / P1 | `REQ-EN-CFG-001`, `REQ-EN-CFG-003`; [Vehicle variants](../../01b-vehicle-variants/README.md) | Variant matrix build (`ATP-EN-COOLP-DOM`) | `SCN-EN-COOLP-01`, `SCN-EN-COOLP-05` |
| `REQ-EN-COOLP-CFG-02` | SYS.2 / SWE.2 | `shed_level` from `ECU-EN-PWR` shall map to a calibrated pump-duty ceiling table per variant *(assumption)*, with battery-protection cooling demand exempt from comfort shedding. | Parked energy budget versus thermal safety | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-PER-004`, `ECU-EN-PWR`, `ECU-EN-IBS` | HIL shed-level sweep (`STP-EN-COOLP-SYS2`) | `SCN-EN-COOLP-05` |
| `REQ-EN-COOLP-CFG-03` | SWE.1 / SWE.2 | Invalid, missing or downgraded flow-map/end-stop CRC shall disable adaptive control, apply the safe default valve position and conservative fixed pump ceiling, and set a configuration DTC. | Prevent unsafe calibration mismatch after service or OTA | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004`, `REQ-EN-COOLP-SEC-03` | Config corruption injection (`UTP-EN-COOLP-SWE4`) | `SCN-EN-COOLP-06` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-COOLP-IF-01` | SYS.2 / SWE.2 | CAN FD reception of `flow_req`, `valve_req`, `loop_priority`, `shed_level` and `coolant_flow_valid` shall use E2E CRC + alive counter + timeout supervision *(illustrative profile selection)*; signals carry physical units and explicit byte order in DBC/ARXML. | Detect corrupted, stale or mis-scaled cross-ECU values | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E error injection (`ITP-EN-COOLP-SWE2`) | `SCN-EN-COOLP-02`, `SCN-EN-COOLP-04` |
| `REQ-EN-COOLP-IF-02` | SYS.2 / HWE | Local LIN / PWM channels shall drive pump speed and valve position with timeout, response-error and end-stop supervision; flow sensor and NTC pair shall be acquired with open/short circuit detection. | Regional I/O fault detection at G2 | QM / ASIL-B *(illustrative)* / P1 | D6 derivation row `ECU-EN-COOLP`; public LIN/PWM pump control datasheet accessed 2026-12-26 | LIN bus fault and sensor bench (`STP-EN-COOLP-HWE`) | `SCN-EN-COOLP-01`, `SCN-EN-COOLP-03` |
| `REQ-EN-COOLP-IF-03` | SYS.2 / SWE.2 | SOME/IP+S2S translation at the `ZCU-FR`/`ZCU-RR` boundary shall map `ECU-EN-TSUP` capacity services to CAN FD signal groups without changing E2E-protected payload semantics; gPTP timebase used where timestamped flow demand is configured *(assumption)*. | Zonal-to-HPC middleware interoperability | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-003`, `ECU-EN-TSUP` | S2S translator conformance (`ITP-EN-COOLP-SWE2`) | `SCN-EN-COOLP-01`, `SCN-EN-COOLP-02` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-COOLP-ENV-01` | HWE / SYS.2 | ECU and pump/valve drives shall withstand ISO 16750-2:2023 code A (6–16 V DC, 18 V / 60 min) and load-dump transients without uncontrolled pump activation or loss of safe valve default. | Electrical transient robustness | ASIL-B *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26 | Transient generator bench (`STP-EN-COOLP-HWE`) | `SCN-EN-COOLP-03` |
| `REQ-EN-COOLP-ENV-02` | HWE | ECU, pump harness and LIN valve wiring shall satisfy UN R10 07 series conducted/radiated emission and immunity requirements with PWM pump switching active during charging and standby. | Type-approval EMC | QM / P0 | [UN R10 07 series, EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26; ISO 11451 / 11452 / CISPR 25 | EMC chamber test (`STP-EN-COOLP-HWE`) | `SCN-EN-COOLP-01`, `SCN-EN-COOLP-05` |
| `REQ-EN-COOLP-ENV-03` | HWE / SYS.2 | Pump and ECU shall be qualified for ISO 16750-4:2023 climatic code selected for pump-bay / underbody mounting *(assumption)* and glycol-water 50/50 medium *(sourced representative medium)*, with dry-run and thermal derate supervision *(illustrative)*. | Coolant environment and dry-run protection | ASIL-B *(illustrative)* / P1 | [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) accessed 2026-12-26; [public pump datasheet](https://www.bosch-ibusiness.com/en-2/products/product-categories/auxiliary-pumps-and-valves/pde-039202500h/pde-039202500h.pdf) accessed 2026-12-26 | Thermal chamber + dry-run bench (`STP-EN-COOLP-HWE`) | `SCN-EN-COOLP-03`, `SCN-EN-COOLP-07` |

---

## 4. V-Model Chain and Paired Test Artefacts

Development and test artefacts use the Spec Kit + `spec-kit-v-model` ID schema (`REQ`/`HAZ`/`SYS`/`ARCH`/`MOD` paired with `ATP`/`STP`/`ITP`/`UTP`). Each exit gate carries `**Status**: Approved`; the `Implements`-directive guard forbids a requirement without a paired test and vice versa.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EN-COOLP-DOM-001`, `HAZ-EN-COOLP-001` | Local coolant loop closure policy, medium and environmental envelope (ISO 16750-2/-4, UN R10), variants `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-EN-COOLP-DOM-001` | Vehicle acceptance: fast-charge cooling, valve routing, stall reaction, EMC compliance | `ECU-EN-COOLP`, `UC-EN-011`, `UC-EN-009` | G0→G1 |
| `SYS.1` | `REQ-EN-COOLP-SYS1-001` | Customer-visible `UC-EN-COOLP-01..07`, Safety Goal loss of required coolant flow, FTTI < 100 ms *(illustrative)* | `ATP-EN-COOLP-SYS1-001` | Vehicle HARA acceptance, battery cooling under fast charge, flow-loss detection | `REQ-EN-COOLP-FUN-01..04`, `REQ-EN-COOLP-SAF-01` | G1 |
| `SYS.2` | `SYS-EN-COOLP-001`, `HAZ-EN-COOLP-002` | Allocation to G2 `ZCU-FR`/`ZCU-RR`, TSR, local loop-closure hierarchy L1–L4, E2E, LIN/PWM/ADC topology, SEooC-FFI contract | `STP-EN-COOLP-SYS2-001` | HIL: flow step, valve contention, pump stall, air-lock, E2E loss, sensor plausibility, shed sweep | All `REQ-EN-COOLP-*` | G2 |
| `HWE` | `ARCH-EN-COOLP-HW-001` | PWM/LIN pump and valve drivers, Hall/Δp flow sensor, NTC pair, eFuse feed, ISO 16750-2/-4 and UN R10 margins | `STP-EN-COOLP-HWE-001` | Bench: transient pulses, flow sensor accuracy, dry-run, thermal chamber, EMC chamber | `REQ-EN-COOLP-SAF-01`, `REQ-EN-COOLP-ENV-01..03` | G2 |
| `SWE.1` | `REQ-EN-COOLP-SWE1-001` | SSR for local flow closure, pump/valve protection, plausibility cross-check, Dem reporting, `0x29` Authentication, map CRC | `STP-EN-COOLP-SWE1-001` | SIL requirement verification with injected sensor/E2E faults and UDS stimulus | `REQ-EN-COOLP-FUN-*`, `REQ-EN-COOLP-SAF-*`, `REQ-EN-COOLP-SEC-*` | G3 |
| `SWE.2` | `ARCH-EN-COOLP-SW-001` | AUTOSAR CP layering, 4-SWC partitioning across two zone instances, RTE/VFB ports, OS tasks/partitions, Dem/Dcm integration, S2S translation | `ITP-EN-COOLP-SWE2-001` | SIL/bus integration: RTE wiring, LIN/PWM, E2E, SecOC, UDS `0x19`/`0x22`/`0x27`/`0x29`/`0x31`, FFI check | `ARCH-EN-COOLP-SW-001`, `REQ-EN-COOLP-IF-01..03` | G3 |
| `SWE.3` | `MOD-EN-COOLP-001` | Runnable and state-machine contracts, bounded flow estimator, debounce counters, stall/air-lock decision, return codes | `UTP-EN-COOLP-SWE3-001` | Unit test: boundary flows, stuck sensor values, injected ADC/E2E faults, stubbed Dem | `MOD-EN-COOLP-001`, all 4 SWCs | G4 |
| `SWE.4` | `MOD-EN-COOLP-002` | Static-allocation MISRA C:2025 / CERT C constructs, bounded loops, fixed-point arithmetic, explicit initialisation | `UTP-EN-COOLP-SWE4-001` | Static analysis, MC/DC structural coverage *(illustrative target)*, stack/WCET check | `MOD-EN-COOLP-002`, `REQ-EN-COOLP-SEC-03` | G5 |

**Traceability witness:** `REQ-EN-COOLP-DOM-001` → `REQ-EN-COOLP-SYS1-001` → `SYS-EN-COOLP-001` → `REQ-EN-COOLP-SWE1-001` → `ARCH-EN-COOLP-SW-001` → `MOD-EN-COOLP-001` → `MOD-EN-COOLP-002`, mirrored 1:1 by `ATP`/`STP`/`ITP`/`UTP` rows above; recorded in `book/04-requirements/traceability-matrix.md` (D6 slices). **Status**: Approved *(pending OEM HARA and hydraulic calibration)*.

**Implements directives:** `REQ-EN-COOLP-SYS1-001` **Implements**: `REQ-EN-COOLP-DOM-001`; `SYS-EN-COOLP-001` **Implements**: `REQ-EN-COOLP-SYS1-001`, `HAZ-EN-COOLP-001`; `ARCH-EN-COOLP-HW-001` **Implements**: `SYS-EN-COOLP-001`, `HAZ-EN-COOLP-002`; `REQ-EN-COOLP-SWE1-001` **Implements**: `SYS-EN-COOLP-001`; `ARCH-EN-COOLP-SW-001` **Implements**: `REQ-EN-COOLP-SWE1-001`; `MOD-EN-COOLP-001` **Implements**: `ARCH-EN-COOLP-SW-001`; `MOD-EN-COOLP-002` **Implements**: `MOD-EN-COOLP-001`. Paired test directives: `ATP-EN-COOLP-DOM-001` / `ATP-EN-COOLP-SYS1-001`, `STP-EN-COOLP-SYS2-001` / `STP-EN-COOLP-HWE-001` / `STP-EN-COOLP-SWE1-001`, `ITP-EN-COOLP-SWE2-001`, `UTP-EN-COOLP-SWE3-001` / `UTP-EN-COOLP-SWE4-001` each **Implements** the sibling development artefact at the same level. **Status**: Approved.

---

## 5. Software Architecture and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph APP["ASIL-B Flow Closure Partition and QM Diagnostics Partition"]
        PWM["SWC-EN-COOLP-PWM: pump speed and motor protection"]
        VALVE["SWC-EN-COOLP-VALVE: valve position and end-stop"]
        FLOW["SWC-EN-COOLP-FLOW: local closure and plausibility"]
        DIAG["SWC-EN-COOLP-DIAG: Dem UDS config and auth"]
    end
    subgraph RTE["AUTOSAR RTE and VFB"]
        PORTS["Sender Receiver and Client Server ports"]
        E2ET["E2E Transformer"]
    end
    subgraph BSW["AUTOSAR CP Basic Software"]
        COM["COM and CAN FD + LIN stack"]
        SECOC["SecOC"]
        DEM["Dem and FiM"]
        DCM["Dcm and UDS"]
        OS["AUTOSAR OS tasks and OS-Applications"]
        ADC["ADC and IoHwAb"]
        PWMDRV["PWM Driver"]
        NVM["NvM and flow map CRC"]
    end
    FLOW --> PORTS
    PWM --> PORTS
    VALVE --> PORTS
    DIAG --> PORTS
    PORTS --> E2ET
    E2ET --> COM
    COM --> SECOC
    ADC --> FLOW
    PWMDRV --> PWM
    FLOW --> PWM
    FLOW --> VALVE
    PWM --> DEM
    VALVE --> DEM
    FLOW --> DEM
    DIAG --> DCM
    DCM --> DEM
    DIAG --> NVM
    OS --> FLOW
    OS --> PWM
    OS --> VALVE
    OS --> DIAG
```

```mermaid
flowchart TD
    START["Evaluate local flow demand and sensor set"] --> E2E{"E2E and map CRC valid"}
    E2E -->|"no"| FALL["Use last valid demand with conservative ceiling"]
    E2E -->|"yes"| SENS{"Flow and NTC plausibility OK"}
    SENS -->|"no"| SAFE["Safe state: pump duty 0 valve safe default flow_valid false"]
    SENS -->|"yes"| ERR{"Flow error within deadband"}
    ERR -->|"yes"| HOLD["Hold pump duty and valve position"]
    ERR -->|"no"| STALL{"High duty with near-zero flow"}
    STALL -->|"yes"| SAFE
    STALL -->|"no"| CMD["Compute bounded PWM duty and valve trim"]
    CMD --> LIM{"Pump current and case temp within limits"}
    LIM -->|"no"| DERATE["Derating and Dem stall or thermal event"]
    LIM -->|"yes"| OUT["Dispatch PWM LIN and publish coolant_flow"]
    DERATE --> SAFE
    FALL --> SENS
```

```mermaid
sequenceDiagram
    participant TSUP as "ECU-EN-TSUP"
    participant BTH as "ECU-EN-BTHERM"
    participant FLOW as "SWC-EN-COOLP-FLOW"
    participant PWM as "SWC-EN-COOLP-PWM"
    participant VALVE as "SWC-EN-COOLP-VALVE"
    participant ACT as "Pump and multi-way valve"
    TSUP->>FLOW: "flow_req valve_req loop_priority E2E protected"
    BTH->>FLOW: "battery_cooling_demand"
    FLOW->>VALVE: "valve_target and end_stop_check"
    VALVE->>ACT: "LIN or PWM valve_cmd"
    ACT-->>VALVE: "valve_pos and fault"
    FLOW->>PWM: "pump_speed_target"
    PWM->>ACT: "PWM or LIN pump_speed_cmd"
    ACT-->>FLOW: "coolant_flow inlet_t outlet_t pump_i"
    alt "stall or flow loss"
        FLOW->>PWM: "pump_speed_target = 0"
        FLOW->>VALVE: "valve_safe_default"
        FLOW->>BTH: "coolant_flow_valid = FALSE"
        FLOW->>FLOW: "SWC-EN-COOLP-DIAG reports Dem event"
    else "normal closure"
        FLOW->>TSUP: "coolant_flow pump_rpm valve_pos"
    end
```

```mermaid
stateDiagram-v2
    [*] --> OFF
    state "OFF: IG_OFF and sleep" as OFF
    state "INIT: map CRC and end-stop check" as INIT
    state "REGULATE: local flow loop closed" as REGULATE
    state "FALLBACK: last valid local demand" as FALLBACK
    state "DERATED: pump ceiling reduced" as DERATED
    state "TEACH: authenticated end-stop learning" as TEACH
    state "SAFE_STATE: pump off valve default" as SAFE_STATE
    OFF --> INIT: "wakeup AND supply in range"
    INIT --> SAFE_STATE: "map_crc_invalid OR sensor_fault"
    INIT --> REGULATE: "valid flow_req AND sensors plausible"
    INIT --> FALLBACK: "arbitration_absent AND valid_local_demand"
    REGULATE --> DERATED: "shed_level_high OR thermal_derate"
    DERATED --> REGULATE: "ceiling_restored"
    FALLBACK --> REGULATE: "arbitration_restored"
    REGULATE --> SAFE_STATE: "pump_stall OR air_lock OR flow_loss"
    DERATED --> SAFE_STATE: "flow_loss OR sensor_implausible"
    REGULATE --> TEACH: "0x29 auth AND service_mode AND no_thermal_demand"
    TEACH --> INIT: "learning_complete AND crc_stored"
    SAFE_STATE --> INIT: "ignition_cycle AND fault_cleared"
    SAFE_STATE --> OFF: "IG_OFF"
```

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-EN-COOLP-PWM` — Pump Speed Regulation and Motor Protection

**Responsibility:** converts `pump_speed_target` into bounded PWM duty or LIN speed command, supervises pump motor current, stall and overtemperature, and enforces shed and thermal ceilings. AUTOSAR CP ASIL-B *(illustrative)*. **Interface contract:** `Pump_Target` from `SWC-EN-COOLP-FLOW`, `Pump_Status` (`pump_rpm`, `pump_i`, `pump_stall`, `pump_duty`), PWM Driver / LIN interface and `ECU-EN-EFUSE` `trip_flag`.

```mermaid
flowchart TD
    TGT["Pump_Target from FLOW"] --> CLAMP["Clamp to variant ceiling and shed limit"]
    CLAMP --> DRV["PWM duty or LIN speed command"]
    FB["pump_i pump_rpm motor_temp"] --> STALL{"Current high and RPM low"}
    FB --> THERM{"Motor temp above derate"}
    STALL -->|"yes"| TRIP["Zero duty and latch stall DTC"]
    THERM -->|"yes"| DERATE["Reduce duty ceiling"]
    THERM -->|"no"| OUT["Publish Pump_Status"]
    DERATE --> DRV
    TRIP --> OUT
```

```mermaid
flowchart TD
    EN{"Feed enabled and EFUSE trip clear"} -->|"no"| SAFE["Zero duty safe state"]
    EN -->|"yes"| R{"Requested RPM within calibrated range"}
    R -->|"no"| SAFE
    R -->|"yes"| I{"Pump current below stall threshold"}
    I -->|"no"| SAFE
    I -->|"yes"| T{"Motor electronics temp below ceiling"}
    T -->|"no"| RED["Apply thermal derate factor"]
    T -->|"yes"| ON["Regulate to requested speed"]
    RED --> ON
```

```mermaid
sequenceDiagram
    participant FLOW as "SWC-EN-COOLP-FLOW"
    participant PWM as "SWC-EN-COOLP-PWM"
    participant DRV as "PWM or LIN driver"
    participant EFUSE as "ECU-EN-EFUSE"
    participant DEM as "Dem"
    FLOW->>PWM: "pump_speed_target and shed_ceiling"
    EFUSE->>PWM: "pump_i trip_flag"
    PWM->>PWM: "Clamp target and check stall"
    PWM->>DRV: "Set duty or LIN speed"
    DRV-->>PWM: "pump_rpm and motor_temp"
    alt "stall or trip"
        PWM->>DRV: "Zero duty"
        PWM->>DEM: "Report pump_stall event"
        PWM-->>FLOW: "Pump_Status STALLED"
    else "normal"
        PWM-->>FLOW: "Pump_Status OK"
    end
```

### 6.2 `SWC-EN-COOLP-VALVE` — Multi-Way Valve Positioning and End-Stop Learning

**Responsibility:** commands the multi-way / 3-way coolant valve to the arbitrated branch position, verifies achieved `valve_pos`, detects end-stop and stall faults, and performs authenticated teaching in service mode. AUTOSAR CP ASIL-B safety path + QM teaching *(illustrative split)*. **Interface contract:** `Valve_Target`, `Valve_Status` (`valve_pos`, `valve_stall`, `end_stop_learned`), LIN/PWM actuator interface, NvM teaching block with CRC.

```mermaid
flowchart TD
    TGT["Valve_Target from FLOW"] --> RNG{"Target within learned end-stop range"}
    RNG -->|"no"| SAFE["Reject and move to safe default"]
    RNG -->|"yes"| DRV["Drive valve actuator with slew limit"]
    POS["Achieved valve_pos and current"] --> CMP{"Position error within tolerance"}
    CMP -->|"no"| STALL["End-stop or gear stall DTC"]
    CMP -->|"yes"| OK["Publish Valve_Status"]
    STALL --> SAFE
```

```mermaid
flowchart TD
    REQ{"Valve request received"} -->|"no"| HOLD["Hold last valid position"]
    REQ -->|"yes"| AUTH{"Service teach mode with 0x29 auth"}
    AUTH -->|"yes"| TEACH["Bounded end-stop sweep and CRC store"]
    AUTH -->|"no"| NORM{"Target corroborated by TSUP"}
    NORM -->|"no"| SAFE["Safe default valve position"]
    NORM -->|"yes"| MOVE["Slew-limited move and position verify"]
    TEACH --> HOLD
    MOVE --> HOLD
```

```mermaid
sequenceDiagram
    participant FLOW as "SWC-EN-COOLP-FLOW"
    participant VALVE as "SWC-EN-COOLP-VALVE"
    participant DIAG as "SWC-EN-COOLP-DIAG"
    participant ACT as "Multi-way valve LIN or PWM"
    FLOW->>VALVE: "valve_target and safe_default"
    VALVE->>ACT: "position_cmd with slew limit"
    ACT-->>VALVE: "valve_pos actuator_i fault"
    alt "end-stop mismatch"
        VALVE->>DIAG: "Valve stall event"
        VALVE->>ACT: "Move to safe_default"
        VALVE-->>FLOW: "Valve_Status FAULT"
    else "position reached"
        VALVE-->>FLOW: "Valve_Status OK"
    end
```

### 6.3 `SWC-EN-COOLP-FLOW` — Local Flow Closure, Estimation and Plausibility

**Responsibility:** closes the local hydraulic loop using measured `coolant_flow`, pump duty/current and inlet/outlet NTC `ΔT`; computes bounded flow error and pump speed target; detects stall, air-lock and sensor implausibility. AUTOSAR CP ASIL-B *(illustrative)*. **Interface contract:** `flow_req`, `valve_req` from CAN FD/S2S; `coolant_flow`, `coolant_flow_valid`, `pump_speed_target`, `valve_target` to peer SWCs and `ECU-EN-TSUP`/`ECU-EN-BTHERM`.

```mermaid
flowchart TD
    DEMAND["Local flow demand and last valid fallback"] --> EST["Flow and dT plausibility estimator"]
    SENS["Hall or dp flow and NTC inlet outlet"] --> EST
    EST --> PL{"Sensor corroboration OK"}
    PL -->|"no"| INVALID["coolant_flow_valid false and derate"]
    PL -->|"yes"| ERR["Compute bounded flow error"]
    ERR --> STALL{"Duty high and flow near zero"}
    STALL -->|"yes"| SAFE["Pump zero valve default Dem event"]
    STALL -->|"no"| PID["Bounded duty and valve trim"]
    PID --> OUT["Publish coolant_flow and targets"]
    INVALID --> SAFE
```

```mermaid
flowchart TD
    IN{"E2E demand valid"} -->|"no"| LAST["Use last valid local demand with conservative ceiling"]
    IN -->|"yes"| V{"coolant_flow_valid"}
    LAST --> V
    V -->|"no"| FAIL["Safe state and flow_loss DTC"]
    V -->|"yes"| D{"Measured flow matches requested band"}
    D -->|"yes"| OK["Maintain closed-loop regulation"]
    D -->|"no"| ADJ{"Flow deficit with high pump current"}
    ADJ -->|"yes"| BLOCK["Blocked valve or air-lock safe state"]
    ADJ -->|"no"| TRIM["Trim pump duty within bounded rate"]
    TRIM --> OK
```

```mermaid
sequenceDiagram
    participant SENS as "Flow and NTC sensors"
    participant FLOW as "SWC-EN-COOLP-FLOW"
    participant PWM as "SWC-EN-COOLP-PWM"
    participant VALVE as "SWC-EN-COOLP-VALVE"
    participant BTH as "ECU-EN-BTHERM"
    SENS->>FLOW: "coolant_flow inlet_t outlet_t"
    FLOW->>FLOW: "Check range slope and dT corroboration"
    alt "plausible"
        FLOW->>PWM: "Adjusted pump_speed_target"
        FLOW->>VALVE: "Verified valve_target"
        FLOW->>BTH: "coolant_flow_valid = TRUE"
    else "implausible or flow loss"
        FLOW->>PWM: "pump_speed_target = 0"
        FLOW->>VALVE: "safe_default"
        FLOW->>BTH: "coolant_flow_valid = FALSE"
    end
```

### 6.4 `SWC-EN-COOLP-DIAG` — Diagnostics, UDS, Configuration and Security

**Responsibility:** owns Dem/FiM reporting, UDS `0x19`/`0x22`/`0x27`/`0x29`/`0x31`/`0x2E` handling, authentication rate limiting, and CRC-checked flow-map/teaching storage. AUTOSAR CP QM + SEC partition *(illustrative)*. **Interface contract:** Dcm callbacks, Dem events, NvM CRC blocks, HSM challenge-response; forwards interlock-checked service requests only via RTE to peer SWCs.

```mermaid
flowchart TD
    REQ["UDS request"] --> SVC{"Service ID"}
    SVC -->|"0x19 0x22"| READ["Read DTC or DID snapshot"]
    SVC -->|"0x31 0x2E"| AUTH{"0x29 Authentication passed"}
    AUTH -->|"no"| NRC["NRC 0x33 and security event"]
    AUTH -->|"yes"| INTERLOCK{"No thermal demand and flow safe"}
    INTERLOCK -->|"no"| NRC
    INTERLOCK -->|"yes"| FWD["Forward bounded routine via RTE"]
    SVC -->|"0x27"| LEG["Legacy SecurityAccess rate-limited"]
    READ --> RESP["Dcm response"]
    NRC --> RESP
    FWD --> RESP
    LEG --> RESP
```

```mermaid
flowchart TD
    BOOT["NvM flow map and teaching load"] --> CRC{"CRC and monotonic version valid"}
    CRC -->|"no"| FAIL["Set config DTC disable adaptive map safe valve default"]
    CRC -->|"yes"| RX{"UN R156 RXSWIN verified and not downgraded"}
    RX -->|"no"| FAIL
    RX -->|"yes"| OK["Publish calibrated flow map and end-stops"]
```

```mermaid
sequenceDiagram
    participant TST as "Diagnostic tester"
    participant DCM as "Dcm and UDS"
    participant DIAG as "SWC-EN-COOLP-DIAG"
    participant HSM as "HSM challenge response"
    participant VALVE as "SWC-EN-COOLP-VALVE"
    TST->>DCM: "0x29 Authentication request"
    DCM->>DIAG: "Authenticate"
    DIAG->>HSM: "Verify challenge response"
    HSM-->>DIAG: "Authenticated or failed"
    alt "authenticated"
        TST->>DCM: "0x31 Valve end-stop check"
        DCM->>DIAG: "Routine start"
        DIAG->>VALVE: "Interlock-checked bounded sweep"
        VALVE-->>DIAG: "End-stop result"
        DIAG-->>DCM: "Routine result"
    else "failed"
        DIAG-->>DCM: "NRC 0x33 and rate-limit timer"
    end
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values, flow thresholds and FTTI allocations below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-COOLP-01` | Pump stall / motor overcurrent / driver fault | `SWC-EN-COOLP-PWM` | Pump duty 0, valve safe default, Dem freeze frame | `0x19`, `0x22` DID `F3A1` | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-02` | Valve end-stop mismatch / actuator stall | `SWC-EN-COOLP-VALVE` | Move to safe default, latch fault | `0x19`, `0x31` valve test | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-03` | Flow loss / air-lock / blocked loop (high duty, near-zero flow) | `SWC-EN-COOLP-FLOW` | `coolant_flow_valid = FALSE`, pump 0, notify `ECU-EN-BTHERM` | `0x19` + extended data | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-04` | Flow sensor or inlet/outlet NTC open / short / drift | `SWC-EN-COOLP-FLOW` | Derate then invalidate `coolant_flow`, safe default | `0x19`, `0x22` DID `F3A2` | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-05` | LIN pump/valve timeout or response error | `SWC-EN-COOLP-PWM` / `VALVE` | Pump 0, valve safe default | `0x19`, `0x31` actuator test | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-06` | `flow_req` / `valve_req` E2E CRC or counter error | `SWC-EN-COOLP-FLOW` | Local last-valid-demand fallback with conservative ceiling | `0x19`, `0x22` DID `F3A3` | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-07` | `ECU-EN-EFUSE` pump feed trip | `SWC-EN-COOLP-PWM` | Pump disabled, branch fault reported | `0x19` | QM / ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-08` | Flow map / end-stop CRC invalid or RXSWIN downgrade | `SWC-EN-COOLP-DIAG` | Adaptive map disabled, safe valve default | `0x19`, `0x2E`, `0x22` | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-09` | Diagnostic authentication failure / teaching bypass attempt | `SWC-EN-COOLP-DIAG` | NRC `0x33`, security-event log, lock timer | `0x29`, `0x27`, `0x19` | SEC |
| `DTC-EN-COOLP-10` | Pump thermal derate or dry-run detected | `SWC-EN-COOLP-PWM` / `FLOW` | Duty ceiling reduced then pump off | `0x19`, `0x22` DID `F3A4` | ASIL-B *(illustrative)* |

**Open calibration items:** (1) OEM HARA to confirm ASIL-B *(illustrative)* and FTTI < 100 ms *(illustrative)*; (2) pump and valve supplier interface (PWM vs LIN), flow sensor type (Hall vs differential pressure) and pump flow map *(assumption)*; (3) local fallback demand ceiling and sensor plausibility deadbands *(assumption)*; (4) `ECU-EN-TSUP` priority order and 65 °C coolant derate point, flagged *G-D6-07* in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md); (5) E2E profile, DataIDs and SecOC freshness values *(illustrative)*; (6) numeric DTC/DID/RID allocation.

---

## Reality Cross-Check

1. **Local loop closure matches production actuator architecture.** Representative 12 V electric coolant pumps provide precise PWM or LIN speed control, integrated diagnostics and 1000–1200 L/h flow at 0.94–1.7 bar with 50/50 water-glycol medium and IPX7/IPX9K protection ([public electric cooling pump datasheet](https://www.bosch-ibusiness.com/en-2/products/product-categories/auxiliary-pumps-and-valves/pde-039202500h/pde-039202500h.pdf), accessed 2026-12-26; [public PCE2-XL datasheet](https://www.bosch-ibusiness.com/en-2/products/product-categories/auxiliary-pumps-and-valves/pce-039202453g/pce-039202453g.pdf), accessed 2026-12-26). Public HIL thermal-management work demonstrates PWM pump drive, Hall-effect flow sensor and NTC coolant temperature measurement closed around a microcontroller ([HIL closed-loop TMS study](https://www.mdpi.com/2076-3417/16/21/10892), accessed 2026-12-26). This confirms the local closure in §1.1 and §1.2, while the pump ratings are representative, not vehicle requirements.
2. **Valve contention is a system-level reality, not a local optimization.** *G-D6-07* in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) documents integrated thermal management with multi-way valves coupling battery, motor/inverter and cabin loops, and reports 1.5 / 2.5 / 3.5 L/min battery-loop flow comparisons with 2.5 L/min as a balanced operating point in the studied case. Hence `ECU-EN-COOLP` consumes `ECU-EN-TSUP` arbitration and retains a local fallback rather than deciding cross-loop priority itself, and no universal target flow is hard-coded.
3. **Safety ownership boundary.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) excludes electric shock, fire, smoke, heat and energy-release hazards unless directly caused by malfunctioning E/E behaviour. A coolant-pump E/E stall that causes battery overheating is in the ISO 26262 safety argument, whereas coolant chemistry and passive leak consequences remain with battery/thermal electrical-safety standards. Independent G1/G4 thermal trip stays with `ECU-EN-BTHERM` and `ECU-PT-BMS`; `ECU-EN-COOLP` is not credited with it.
4. **Flow sensing and estimator limits.** A differential-pressure or Hall flow sensor can fail silently in a stuck-high or offset mode. §3.3 therefore forbids treating a single sensor as authoritative and requires cross-check against pump duty/current and inlet/outlet `ΔT`; the estimator coefficients and deadbands remain *(assumption)* pending rig characterization.
5. **E2E limits.** [AUTOSAR CP SWS E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26) does not guarantee data actuality and cannot call Dem/DET; `SWC-EN-COOLP-FLOW` implements timeout supervision and Dem reporting explicitly.
6. **EMC with PWM active.** UN R10 07 series (EUR-Lex 2026/2583) charging-mode grid coupling and 2–6 GHz radiated immunity ([EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26) must be qualified with the pump switching at representative duty, because pump PWM is a conducted-emission source on the 12 V harness shared with sensitive zone sensors.

---

## References

- ISO 26262-3:2018 — Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Product development at the hardware level: https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (coexistence criteria): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` SecurityAccess, `0x29` Authentication): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- ISO 16750-4:2023 — Environmental conditions and testing — Part 4: Climatic loads: https://www.iso.org/standard/77580.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (in force 2026-06-04), Software Updates Management System and RXSWIN: https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of Diagnostic Event Manager (Dem): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- AUTOSAR CP R26-11 — Overview of Functional Safety Measures in AUTOSAR: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf (accessed 2026-12-26)
- Public electric coolant pump datasheet — 12 V PWM/LIN speed control, 1200 L/h at 1.7 bar, 50/50 water-glycol, integrated diagnostics: https://www.bosch-ibusiness.com/en-2/products/product-categories/auxiliary-pumps-and-valves/pde-039202500h/pde-039202500h.pdf (accessed 2026-12-26)
- Public PCE2-XL electric coolant pump datasheet — 12 V PWM, 1000 L/h at 0.94 bar, integrated fault diagnosis: https://www.bosch-ibusiness.com/en-2/products/product-categories/auxiliary-pumps-and-valves/pce-039202453g/pce-039202453g.pdf (accessed 2026-12-26)
- Public HIL implementation and validation of a closed-loop EV thermal management system (PWM pump, Hall flow sensor, NTC): https://www.mdpi.com/2076-3417/16/21/10892 (accessed 2026-12-26)
- [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) and [D6 domain V-Model](../domains/06-energy-charging-thermal.md) (accessed 2026-12-26)

