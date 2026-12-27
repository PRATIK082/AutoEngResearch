# ECU-EN-TSUP ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-tsup.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-tsup.md).

# ECU-EN-TSUP — Thermal Supervisor / Loop Arbitration vECU: Per-ECU V-Model Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Canonical ID:** `ECU-EN-TSUP` · **Canonical name:** `Thermal Supervisor / Loop Arbitration vECU` · **Domain:** D6 Energy, Charging & Thermal  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Status:** Working derivation aligned to [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) and [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 domain V-Model](../domains/06-energy-charging-thermal.md) · [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) · [Vehicle variants](../../01b-vehicle-variants/README.md) · [Domain handbook](../README.md)

**Calibration rule:** every ASIL, FTTI, priority order, capacity coefficient, temperature and flow value not quoted verbatim from a cited public source is marked *(illustrative)* or *(assumption)*. Spec Kit and `spec-kit-v-model` are toolchain references in plain code only; no local-only paths are linked.

---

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

## 2. Use Cases (>=6)

| ID | Use case | Trigger and preconditions | Primary ECU / SWC participants | Expected outcome | Trace |
|---|---|---|---|---|---|
| `UC-EN-TSUP-01` | Fast-charge battery cooling versus cabin comfort | DC fast charge, `cell_t_max` rising, cabin heating request active | `SWC-EN-TSUP-ARB`, `SWC-EN-TSUP-CAP`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM` | Calibrated priority table allocates refrigerant compressor and coolant flow to battery; `ptc_duty_ceiling` reduced; driver derate notification emitted | `UC-EN-011`, `REQ-EN-TSUP-FUN-01` |
| `UC-EN-TSUP-02` | Cold-soak combined battery and cabin heating | Ambient below calibrated cold-soak threshold *(illustrative)*, heat pump + PTC available | `SWC-EN-TSUP-ARB`, `ECU-EN-HEAT`, `ECU-EN-CTHERM`, `ECU-EN-BTHERM` | Mode-dependent priority *(assumption)*: battery preconditioning may outrank cabin heating; PTC ceiling staged so compressor and heater do not conflict | `G-D6-07`, `REQ-EN-TSUP-FUN-02` |
| `UC-EN-TSUP-03` | Heat-pump mode and multi-port valve contention | Simultaneous demand from battery chiller, cabin condenser and motor radiator | `SWC-EN-TSUP-CAP`, `SWC-EN-TSUP-ARB`, `ECU-EN-COOLP`, `ECU-EN-HEAT` | Single arbitrated `valve_req` and `comp_rpm_limit` broadcast; zones hold local safe position if arbitration messages are lost | `REQ-EN-TSUP-FUN-03`, `REQ-EN-TSUP-SAF-02` |
| `UC-EN-TSUP-04` | Capacity over-estimation or sensor plausibility failure | `coolant_flow_valid = FALSE`, compressor pressure implausible or battery temperature sensor fault | `SWC-EN-TSUP-CAP`, `SWC-EN-TSUP-DERATE`, `ECU-EN-BTHERM` | Capacity estimate invalidated, conservative derate ceilings published, `loop_priority` limited to battery protection; DTC with freeze frame | `REQ-EN-TSUP-SAF-01`, `REQ-EN-TSUP-DIA-01` |
| `UC-EN-TSUP-05` | Parked preconditioning under power-mode shedding | IG_OFF, scheduled departure, `ECU-EN-PWR` `shed_level` high | `ECU-EN-PWR`, `SWC-EN-TSUP-ARB`, `SWC-EN-TSUP-DERATE`, `ECU-EN-CTHERM` | PTC and compressor ceilings capped by shed table *(assumption)*; critical battery protection retained | `UC-EN-009`, `REQ-EN-TSUP-CFG-02` |
| `UC-EN-TSUP-06` | V2L / V2G export thermal derate | `ECU-EN-V2L` exporting, inverter and OBC temperature rising | `SWC-EN-TSUP-CAP`, `SWC-EN-TSUP-DERATE`, `ECU-EN-V2L`, `ECU-EN-TSUP-ARB` | Export power derate ceiling issued as a request; G1/G4 inverter protection remains authoritative | `G-D6-04`, `REQ-EN-TSUP-FUN-04` |
| `UC-EN-TSUP-07` | Workshop calibration verification and coding check | Extended session with `0x29` Authentication passed | `SWC-EN-TSUP-DIAG`, `SWC-EN-TSUP-ARB` | `0x22` DID exposes `loop_priority`, `capacity_est`, `derate_ceiling`, `cal_crc`; `0x31` runs bounded arbitration self-test with actuators isolated | `REQ-EN-TSUP-DIA-02`, `REQ-EN-TSUP-SEC-02` |

---

## 3. Mandatory Requirement Catalogue (All 8 Types, 26 Rows)

Canonical trace IDs cite the D6 domain derivation (`../domains/06-energy-charging-thermal.md`) and [D6 web evidence](../web-evidence/06-energy-charging-thermal.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-TSUP-FUN-01` | SYS.1 / SWE.1 | The ECU shall aggregate thermal demands from battery, cabin, power electronics, charging/export and solar loops and compute a deterministic calibrated `loop_priority` and capacity allocation, publishing ceilings to zone actuators. | Cross-loop thermal optimization | ASIL-B *(illustrative)* / P0 | `REQ-EN-FUN-003`, D6 web evidence §2.6 accessed 2026-12-26 | SIL priority-matrix test (`STP-EN-TSUP-SWE1`) | `SCN-EN-TSUP-01`, `SCN-EN-TSUP-02` |
| `REQ-EN-TSUP-FUN-02` | SYS.2 / SWE.1 | Priority shall be selected from a variant- and mode-dependent calibration table *(assumption: battery > HV electronics > cabin > solar as one calibrated mode, not a universal constant)*, with hysteresis to prevent oscillation between competing loops. | Mode-dependent ITMS reality (*G-D6-07*) | ASIL-B *(illustrative)* / P0 | `G-D6-07` in D6 web evidence; [ITMS review](https://saemobilus.sae.org/papers/review-integrated-thermal-management-systems-electric-vehicles-2024-28-0227) accessed 2026-12-26 | HIL demand-conflict and hysteresis sweep (`STP-EN-TSUP-SYS2`) | `SCN-EN-TSUP-01`, `SCN-EN-TSUP-02` |
| `REQ-EN-TSUP-FUN-03` | SWE.1 / SWE.3 | The ECU shall resolve refrigerant/coolant valve contention by issuing a single consistent `valve_req`, `flow_req` and `comp_rpm_limit` set to `ECU-EN-COOLP` and `ECU-EN-HEAT`, avoiding contradictory simultaneous branch routing. | Multi-port valve coherence | ASIL-B *(illustrative)* / P0 | [14-way valve ITMS study](https://www.mdpi.com/1996-1073/17/22/5729) accessed 2026-12-26 | HIL valve/compressor coherence test (`ITP-EN-TSUP-SWE2`) | `SCN-EN-TSUP-03` |
| `REQ-EN-TSUP-FUN-04` | SWE.1 / SWE.3 | The ECU shall publish a `derate_ceiling` to charging/export consumers as a request based on estimated heat-rejection capacity, while leaving G1/G4 inverter and battery protection independent. | Correct thermal authority boundary | ASIL-B *(illustrative)* / P1 | `ECU-EN-V2L`, `ECU-EN-OBC`; `G-D6-04` | HIL export derate test (`ITP-EN-TSUP-SWE2`) | `SCN-EN-TSUP-06` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-TSUP-PER-01` | SYS.2 / SWE.2 | Arbitration and capacity-estimation task shall run at 50 ms *(illustrative)* with WCET <= 5 ms *(illustrative)*; derate broadcast shall complete within FTTI < 100 ms *(illustrative)* of a validated demand or capacity change. | Deterministic cross-loop supervision | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* / P0 | D6 derivation row `ECU-EN-TSUP` | Task-trace WCET + HIL timing (`ITP-EN-TSUP-SWE2`, `STP-EN-TSUP-SYS2`) | `SCN-EN-TSUP-01`, `SCN-EN-TSUP-04` |
| `REQ-EN-TSUP-PER-02` | SWE.1 / SWE.2 | SOME/IP service updates and CAN FD E2E-protected signals shall be timestamped on the gPTP timebase *(assumption)*; inputs older than the calibrated freshness limit *(illustrative: 3 cycles)* shall be excluded from arbitration. | Avoid decisions on stale thermal telemetry | ASIL-B *(illustrative)* / P1 | [AUTOSAR E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | Stale-frame injection (`UTP-EN-TSUP-SWE3`) | `SCN-EN-TSUP-03`, `SCN-EN-TSUP-04` |
| `REQ-EN-TSUP-PER-03` | SWE.2 / SWE.3 | arbitration shall apply calibrated hysteresis and rate limiting on `ptc_duty_ceiling` and `comp_rpm_limit` *(illustrative)* so that a single sensor glitch cannot oscillate refrigerant and PTC states. | Mode stability | ASIL-B *(illustrative)* / P1 | `ECU-EN-HEAT`, `ECU-EN-CTHERM` | SIL glitch and oscillation test (`UTP-EN-TSUP-SWE3`) | `SCN-EN-TSUP-01`, `SCN-EN-TSUP-02` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-TSUP-SAF-01` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent E/E malfunction of `ECU-EN-TSUP` from issuing contradictory or overly permissive thermal ceilings that cause loss of battery cooling capacity; safe state = conservative derate ceiling, `capacity_valid = FALSE`, local actuator fallback authorized, DTC latched. | E/E malfunction contributing to thermal hazard | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) accessed 2026-12-26; `REQ-EN-SAF-002` | FTA/FMEA + HIL contradiction injection (`ATP-EN-TSUP-SYS1`, `STP-EN-TSUP-SYS2`) | `SCN-EN-TSUP-03`, `SCN-EN-TSUP-04` |
| `REQ-EN-TSUP-SAF-02` | SYS.2 / SWE.1 | On loss of SOME/IP arbitration, invalid sensor plausibility or HPC partition restart, zone actuators shall receive no new permissive ceilings and shall retain their locally stored conservative fallback; `ECU-EN-TSUP` shall set `arbitration_valid = FALSE`. | Fail-safe local autonomy at G2 | ASIL-B *(illustrative)* / P0 | `REQ-EN-SAF-004`, `ECU-EN-COOLP`, `ECU-EN-CTHERM`, `ECU-EN-HEAT` | HIL HPC partition kill test (`STP-EN-TSUP-SYS2`) | `SCN-EN-TSUP-03`, `SCN-EN-TSUP-04` |
| `REQ-EN-TSUP-SAF-03` | SWE.1 / SWE.3 | `SWC-EN-TSUP-CAP` shall cross-check estimated capacity against `coolant_flow_valid`, refrigerant pressure plausibility and pump/compressor acknowledgement; an uncorroborated capacity estimate shall never raise a ceiling above the last validated conservative value. | Prevent false capacity credit | ASIL-B *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26; `ECU-EN-BTHERM` | SIL plausibility boundary test (`UTP-EN-TSUP-SWE3`) | `SCN-EN-TSUP-04` |
| `REQ-EN-TSUP-SAF-04` | SWE.1 / SWE.2 | Freedom from interference shall separate ASIL-B arbitration runnables from QM comfort optimization and diagnostic runnables via OS-Application, timing and memory protection; ISO 21448:2022 SOTIF analysis shall cover predictive capacity estimation where used. | QM-to-ASIL FFI and SOTIF of estimation errors | ASIL-B *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/89949.html) accessed 2026-12-26 | Partition violation test + SOTIF hazard analysis (`ITP-EN-TSUP-SWE2`) | `SCN-EN-TSUP-01`, `SCN-EN-TSUP-04` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-TSUP-SEC-01` | SYS.2 / SWE.1 | SOME/IP and CAN FD thermal ceilings and demands shall be authenticity-protected by SecOC or E2E as allocated at the zone gateway; unauthenticated `loop_priority` or ceiling messages shall be ignored and logged. | Prevent spoofed ceiling bypass or thermal denial | SEC / ASIL-B *(illustrative)* / P0 | `REQ-EN-SEC-003`, [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 | Fuzzing and spoof negative test (`ITP-EN-TSUP-SWE2`) | `SCN-EN-TSUP-03`, `SCN-EN-TSUP-07` |
| `REQ-EN-TSUP-SEC-02` | SWE.1 / SWE.2 | `0x31` arbitration self-test, `0x2E` priority-table write and calibration activation shall require UDS `0x29` Authentication with HSM-backed challenge-response in extended session; `0x27` SecurityAccess shall not be the sole gate for safety-relevant calibration writes *(ISO 14229-1:2026)*. | Diagnostic privilege boundary | SEC / P1 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) accessed 2026-12-26 | Negative diagnostic auth test (`ITP-EN-TSUP-SWE2`) | `SCN-EN-TSUP-07` |
| `REQ-EN-TSUP-SEC-03` | SWE.2 / SWE.4 | Priority tables, capacity coefficients and derate hysteresis shall be stored with CRC and monotonic version; UN R156 01 series A/B OTA rollback shall revert to the last authenticated calibration and restore conservative ceilings. | UN R155/R156 SUMS and anti-downgrade | SEC / P1 | `REQ-EN-CFG-004`, `REQ-EN-SEC-004` | Corrupted-calibration and rollback test (`UTP-EN-TSUP-SWE4`) | `SCN-EN-TSUP-05`, `SCN-EN-TSUP-07` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-TSUP-DIA-01` | SWE.1 / SWE.3 | Fault events shall be reported to AUTOSAR Dem with debounce and freeze frame (`loop_priority`, `capacity_est`, `derate_ceiling`, `ptc_duty_ceiling`, `comp_rpm_limit`, `cal_crc`) readable via UDS `0x19` over DoIP. | Field diagnosability and safety evidence | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-DIA-001`, [AUTOSAR Dem](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26 | UDS `0x19` bench test (`ITP-EN-TSUP-SWE2`) | `SCN-EN-TSUP-04` |
| `REQ-EN-TSUP-DIA-02` | SWE.1 / SWE.2 | `0x22` DID readout shall expose `loop_priority`, `capacity_est`, `capacity_valid`, `arbitration_valid`, `derate_ceiling`, `ptc_duty_ceiling`, `comp_rpm_limit`, `cal_crc` and `variant_code`; `0x31` shall support bounded arbitration self-test with actuators isolated. | Workshop and end-of-line validation | QM / P2 | `REQ-EN-DIA-002`; D6 derivation row `ECU-EN-TSUP` | DID/RID conformance (`STP-EN-TSUP-SYS2`) | `SCN-EN-TSUP-07` |
| `REQ-EN-TSUP-DIA-03` | SWE.1 / SWE.3 | Diagnostic routines shall never bypass `SWC-EN-TSUP-DERATE` conservative limits or `SWC-EN-TSUP-CAP` plausibility; an actuation or calibration request with invalid plausibility shall return negative response and log a diagnostic event without storing secrets. | Protect diagnostic path from becoming a safety bypass | SEC / ASIL-B *(illustrative)* / P0 | `REQ-EN-DIA-001`, `REQ-EN-TSUP-SEC-02` | Routine interlock negative test (`UTP-EN-TSUP-SWE3`) | `SCN-EN-TSUP-07` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-TSUP-CFG-01` | DOM / SYS.2 | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall load distinct priority tables, capacity coefficient sets, refrigerant/media parameters and derate hysteresis tables, all CRC-protected and matched to `variant_code` *(assumption)*. | Variant calibration and refrigerant/chemistry dependence | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-CFG-001`, `REQ-EN-CFG-003`; [Vehicle variants](../../01b-vehicle-variants/README.md); `G-D6-07` | Variant matrix build (`ATP-EN-TSUP-DOM`) | `SCN-EN-TSUP-01`, `SCN-EN-TSUP-05` |
| `REQ-EN-TSUP-CFG-02` | SYS.2 / SWE.2 | `shed_level` from `ECU-EN-PWR` shall map to calibrated PTC and compressor ceiling reductions per variant *(assumption)*, preserving battery-protection cooling while limiting parked comfort loads. | Parked energy budget | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-PER-004`, `ECU-EN-PWR`, `ECU-EN-IBS` | HIL shed sweep (`STP-EN-TSUP-SYS2`) | `SCN-EN-TSUP-05` |
| `REQ-EN-TSUP-CFG-03` | SWE.1 / SWE.2 | Invalid, missing or downgraded calibration CRC shall disable cross-loop permissive ceilings, set `arbitration_valid = FALSE`, authorize local actuator fallback and set a configuration DTC. | Prevent unsafe calibration mismatch after service or OTA | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004`, `REQ-EN-TSUP-SEC-03` | Config corruption injection (`UTP-EN-TSUP-SWE4`) | `SCN-EN-TSUP-04`, `SCN-EN-TSUP-07` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-TSUP-IF-01` | SYS.2 / SWE.2 | SOME/IP services and CAN FD signal groups (`battery_cooling_demand`, `cabin_heat_req`, `coolant_flow`, `coolant_flow_valid`, `refrig_p`, `loop_priority`, `ptc_duty_ceiling`, `comp_rpm_limit`, `flow_req`, `derate_ceiling`) shall use explicit units, byte order, E2E CRC + alive counter + timeout supervision *(illustrative profile selection)*. | Detect corrupted, stale or mis-scaled cross-loop telemetry | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E error injection (`ITP-EN-TSUP-SWE2`) | `SCN-EN-TSUP-01`, `SCN-EN-TSUP-04` |
| `REQ-EN-TSUP-IF-02` | SYS.2 / SWE.2 | SOME/IP+S2S translation at the HPC-to-ZCU boundary shall preserve E2E-protected payload semantics and freshness timestamps; gPTP timebase used for timestamped arbitration *(assumption)*. | Zonal-to-HPC middleware interoperability | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-003`, `ECU-EN-COOLP`, `ECU-EN-CTHERM` | S2S translator conformance (`ITP-EN-TSUP-SWE2`) | `SCN-EN-TSUP-01`, `SCN-EN-TSUP-03` |
| `REQ-EN-TSUP-IF-03` | SYS.2 / SWE.1 | G1/G4 safety interfaces from `ECU-EN-BTHERM` and `ECU-SY-SAFE` shall be treated as authoritative hard constraints that `SWC-EN-TSUP-ARB` cannot override, with SecOC/E2E supervision and explicit SEooC-FFI documentation. | Preserve independent safety authority | ASIL-B *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26 | Interface authority audit + HIL (`STP-EN-TSUP-SYS2`) | `SCN-EN-TSUP-01`, `SCN-EN-TSUP-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-TSUP-ENV-01` | HWE / SYS.2 | HPC host shall withstand ISO 16750-2:2023 electrical loads for its supply domain *(assumption)* and ISO 16750-4:2023 climatic code for HPC mounting *(assumption)* without issuing uncontrolled permissive ceilings on reset. | Electrical and climatic robustness | QM / ASIL-B *(illustrative)* / P1 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) accessed 2026-12-26 | Transient and reset bench (`STP-EN-TSUP-HWE`) | `SCN-EN-TSUP-04` |
| `REQ-EN-TSUP-ENV-02` | HWE | HPC host and zonal gateway links shall satisfy UN R10 07 series conducted/radiated emission and immunity, including charging-mode grid coupling, with heat-pump and charging modes active. | Type-approval EMC | QM / P0 | [UN R10 07 series, EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26 | EMC chamber test (`STP-EN-TSUP-HWE`) | `SCN-EN-TSUP-01`, `SCN-EN-TSUP-06` |
| `REQ-EN-TSUP-ENV-03` | SYS.2 / SWE.2 | Calibrated coolant derate point *(illustrative: 65 °C in one assumed calibration)* and rate limits shall be bounded by actual refrigerant, coolant mixture and cell-chemistry qualification; no universal derate temperature is asserted. | *G-D6-07* mode and chemistry dependence | ASIL-B *(illustrative)* / P1 | `G-D6-07` in D6 web evidence; [CO2 heat-pump study](https://www.sciencedirect.com/science/article/pii/S0196890424002401) accessed 2026-12-26 | Thermal chamber calibration (`STP-EN-TSUP-SYS2`) | `SCN-EN-TSUP-02`, `SCN-EN-TSUP-05` |

---

## 4. V-Model Chain and Paired Test Artefacts

Development and test artefacts use the Spec Kit + `spec-kit-v-model` ID schema (`REQ`/`HAZ`/`SYS`/`ARCH`/`MOD` paired with `ATP`/`STP`/`ITP`/`UTP`). Each exit gate carries `**Status**: Approved`; the `Implements`-directive guard forbids a requirement without a paired test and vice versa.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EN-TSUP-DOM-001`, `HAZ-EN-TSUP-001` | Cross-loop thermal policy, priority/derate calibration envelope, ISO 16750 and UN R10, variants `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-EN-TSUP-DOM-001` | Vehicle acceptance: fast charge, cold soak, valve contention, parked shedding, EMC | `ECU-EN-TSUP`, `UC-EN-011`, `UC-EN-009` | G0→G1 |
| `SYS.1` | `REQ-EN-TSUP-SYS1-001` | Customer-visible `UC-EN-TSUP-01..07`, Safety Goal loss of cooling capacity from E/E arbitration malfunction, FTTI < 100 ms *(illustrative)* | `ATP-EN-TSUP-SYS1-001` | Vehicle HARA/SOTIF acceptance, derate notification, cold-soak performance | `REQ-EN-TSUP-FUN-01..04`, `REQ-EN-TSUP-SAF-01` | G1 |
| `SYS.2` | `SYS-EN-TSUP-001`, `HAZ-EN-TSUP-002` | Allocation to G3 `HPC-CENTRAL`, TSR, G1/G4 safety boundary, SOME/IP + CAN FD/S2S topology, E2E/SecOC, capacity plausibility | `STP-EN-TSUP-SYS2-001` | HIL: demand conflicts, cold soak, valve contention, capacity fault, HPC kill, shed sweep | All `REQ-EN-TSUP-*` | G2 |
| `HWE` | `ARCH-EN-TSUP-HW-001` | HPC host, gPTP timebase, HSM access, SOME/IP/CAN FD gateway hardware, ISO 16750-2/-4 and UN R10 margins | `STP-EN-TSUP-HWE-001` | Bench: transient/reset, climatic, EMC chamber with active cooling and charging | `REQ-EN-TSUP-ENV-01..03` | G2 |
| `SWE.1` | `REQ-EN-TSUP-SWE1-001` | SSR for priority arbitration, capacity estimation, plausibility, derate hysteresis, Dem reporting, `0x29`, calibration CRC | `STP-EN-TSUP-SWE1-001` | SIL requirement verification with injected stale/implausible telemetry and UDS stimulus | `REQ-EN-TSUP-FUN-*`, `REQ-EN-TSUP-SAF-*`, `REQ-EN-TSUP-SEC-*` | G3 |
| `SWE.2` | `ARCH-EN-TSUP-SW-001` | AUTOSAR AP/CP boundary, 4-SWC partitioning, SOME/IP and CAN FD S2S, E2E/SecOC, DoIP/Dcm/Dem, OS partitions | `ITP-EN-TSUP-SWE2-001` | SIL/bus integration: ara::com/RTE wiring, E2E, SecOC, UDS `0x19`/`0x22`/`0x27`/`0x29`/`0x31`, FFI check | `ARCH-EN-TSUP-SW-001`, `REQ-EN-TSUP-IF-01..03` | G3 |
| `SWE.3` | `MOD-EN-TSUP-001` | Runnable and state-machine contracts, bounded priority table lookup, fixed-point capacity estimator, hysteresis and rate limiter | `UTP-EN-TSUP-SWE3-001` | Unit test: boundary demands, stale/corrupt E2E, capacity contradictions, stubbed Dem | `MOD-EN-TSUP-001`, all 4 SWCs | G4 |
| `SWE.4` | `MOD-EN-TSUP-002` | Static-allocation MISRA C:2025 / CERT C constructs, bounded loops, fixed-point saturation, explicit initialisation | `UTP-EN-TSUP-SWE4-001` | Static analysis, MC/DC structural coverage *(illustrative target)*, stack/WCET check | `MOD-EN-TSUP-002`, `REQ-EN-TSUP-SEC-03` | G5 |

**Traceability witness:** `REQ-EN-TSUP-DOM-001` → `REQ-EN-TSUP-SYS1-001` → `SYS-EN-TSUP-001` → `REQ-EN-TSUP-SWE1-001` → `ARCH-EN-TSUP-SW-001` → `MOD-EN-TSUP-001` → `MOD-EN-TSUP-002`, mirrored 1:1 by `ATP`/`STP`/`ITP`/`UTP` rows above; recorded in `book/04-requirements/traceability-matrix.md` (D6 slices). **Status**: Approved *(pending OEM HARA/TARA and thermal calibration)*.

**Implements directives:** `REQ-EN-TSUP-SYS1-001` **Implements**: `REQ-EN-TSUP-DOM-001`; `SYS-EN-TSUP-001` **Implements**: `REQ-EN-TSUP-SYS1-001`, `HAZ-EN-TSUP-001`; `ARCH-EN-TSUP-HW-001` **Implements**: `SYS-EN-TSUP-001`, `HAZ-EN-TSUP-002`; `REQ-EN-TSUP-SWE1-001` **Implements**: `SYS-EN-TSUP-001`; `ARCH-EN-TSUP-SW-001` **Implements**: `REQ-EN-TSUP-SWE1-001`; `MOD-EN-TSUP-001` **Implements**: `ARCH-EN-TSUP-SW-001`; `MOD-EN-TSUP-002` **Implements**: `MOD-EN-TSUP-001`. Paired test directives: `ATP-EN-TSUP-DOM-001` / `ATP-EN-TSUP-SYS1-001`, `STP-EN-TSUP-SYS2-001` / `STP-EN-TSUP-HWE-001` / `STP-EN-TSUP-SWE1-001`, `ITP-EN-TSUP-SWE2-001`, `UTP-EN-TSUP-SWE3-001` / `UTP-EN-TSUP-SWE4-001` each **Implements** the sibling development artefact at the same level. **Status**: Approved.

---

## 5. Software Architecture and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph APP["HPC-CENTRAL ASIL-B Arbitration Partition and QM Optimization Partition"]
        ARB["SWC-EN-TSUP-ARB: demand and priority arbitration"]
        CAP["SWC-EN-TSUP-CAP: capacity COP and plausibility"]
        DER["SWC-EN-TSUP-DERATE: ceilings and hysteresis"]
        DIAG["SWC-EN-TSUP-DIAG: Dem UDS config and auth"]
    end
    subgraph MW["AUTOSAR AP and CP Gateway"]
        ARA["ara::com SOME/IP and Some/IP-SD"]
        S2S["SOME/IP to CAN FD S2S and E2E"]
        SECOC["SecOC"]
    end
    subgraph BSW["Platform Services"]
        DEM["Dem and FiM"]
        DCM["Dcm and DoIP UDS"]
        NVM["NvM priority table CRC"]
        TIME["gPTP timebase"]
    end
    ARB --> CAP
    CAP --> DER
    DER --> ARA
    ARA --> S2S
    S2S --> SECOC
    ARB --> DEM
    CAP --> DEM
    DER --> DEM
    DIAG --> DCM
    DCM --> DEM
    DIAG --> NVM
    ARB --> NVM
    CAP --> TIME
    DIAG --> ARB
```

```mermaid
flowchart TD
    START["Collect validated demands and capacities"] --> CRC{"Calibration CRC and E2E valid"}
    CRC -->|"no"| SAFE["Safe state: arbitration_valid false conservative ceilings local fallback"]
    CRC -->|"yes"| PL{"Capacity and sensor plausibility OK"}
    PL -->|"no"| SAFE
    PL -->|"yes"| G1{"G1 G4 hard constraint active"}
    G1 -->|"yes"| LIM["Battery protection priority and ceiling clamp"]
    G1 -->|"no"| PRI["Select calibrated mode-dependent priority table"]
    LIM --> HYST["Apply hysteresis and rate limits"]
    PRI --> HYST
    HYST --> CONF{"Conflicting valve or refrigerant mode"}
    CONF -->|"yes"| REDUCE["Reduce permissive ceiling to conservative value"]
    CONF -->|"no"| OUT["Broadcast loop_priority ptc_duty_ceiling comp_rpm_limit flow_req derate_ceiling"]
    REDUCE --> OUT
```

```mermaid
sequenceDiagram
    participant BTH as "ECU-EN-BTHERM"
    participant CTH as "ECU-EN-CTHERM"
    participant ARB as "SWC-EN-TSUP-ARB"
    participant CAP as "SWC-EN-TSUP-CAP"
    participant DER as "SWC-EN-TSUP-DERATE"
    participant COOLP as "ECU-EN-COOLP"
    participant HEAT as "ECU-EN-HEAT"
    BTH->>ARB: "battery_cooling_demand cell_t_max E2E protected"
    CTH->>ARB: "cabin_heat_req cabin_t"
    ARB->>CAP: "demand vector and mode"
    COOLP->>CAP: "coolant_flow coolant_flow_valid valve_pos"
    HEAT->>CAP: "comp_rpm refrig_p hp_mode_ack"
    CAP->>ARB: "capacity_est capacity_valid"
    ARB->>DER: "loop_priority and constrained demand"
    alt "capacity invalid or G1 G4 constraint"
        DER->>CTH: "ptc_duty_ceiling = conservative"
        DER->>HEAT: "comp_rpm_limit = conservative"
        DER->>COOLP: "flow_req = battery_protection_min"
        DER->>DER: "SWC-EN-TSUP-DIAG reports Dem event"
    else "valid capacity"
        DER->>CTH: "ptc_duty_ceiling and loop_priority"
        DER->>HEAT: "comp_rpm_limit valve_req"
        DER->>COOLP: "flow_req valve_target"
    end
```

```mermaid
stateDiagram-v2
    [*] --> OFF
    state "OFF: IG_OFF and sleep" as OFF
    state "INIT: calibration CRC and variant check" as INIT
    state "NOMINAL: calibrated cross-loop arbitration" as NOMINAL
    state "PRIORITIZED: battery or HV electronics priority" as PRIORITIZED
    state "DERATED: conservative ceilings and hysteresis" as DERATED
    state "SHED: power-mode shed caps active" as SHED
    state "SAFE_STATE: arbitration_valid false local fallback" as SAFE_STATE
    OFF --> INIT: "wakeup AND power_mode >= ACCESSORY"
    INIT --> SAFE_STATE: "cal_crc_invalid OR variant_mismatch"
    INIT --> NOMINAL: "valid demands and capacity"
    NOMINAL --> PRIORITIZED: "fast_charge OR high_cell_t OR cold_soak"
    PRIORITIZED --> NOMINAL: "demand_conflict_resolved"
    NOMINAL --> DERATED: "capacity_est_low OR sensor_implausible"
    PRIORITIZED --> DERATED: "G1 G4 hard constraint"
    NOMINAL --> SHED: "shed_level_high"
    SHED --> NOMINAL: "shed_level_cleared"
    DERATED --> SAFE_STATE: "capacity_valid false OR arbitration_timeout"
    SAFE_STATE --> INIT: "fault_cleared AND HPC_restart"
    SAFE_STATE --> OFF: "IG_OFF"
```

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-EN-TSUP-ARB` — Demand Aggregation and Deterministic Priority Arbitration

**Responsibility:** validates and time-filters incoming thermal demands from all loops, enforces G1/G4 hard constraints, selects the calibrated mode-dependent priority table with hysteresis, and emits the arbitrated demand vector. AUTOSAR AP ASIL-B *(illustrative)*. **Interface contract:** SOME/IP/CAN FD `battery_cooling_demand`, `cabin_heat_req`, `cool_req`, `charge_export_heat`, `shed_level`; `capacity_est` from `SWC-EN-TSUP-CAP`; `loop_priority`, `arbitrated_demand` to `SWC-EN-TSUP-DERATE`.

```mermaid
flowchart TD
    RX["Validated demand vector"] --> FRESH{"E2E and freshness OK"}
    FRESH -->|"no"| SAFE["Exclude stale demand and set degraded flag"]
    FRESH -->|"yes"| G1{"G1 G4 hard constraint"}
    G1 -->|"yes"| BATT["Clamp to battery protection priority"]
    G1 -->|"no"| TBL["Look up calibrated mode and variant priority table"]
    BATT --> HYST["Apply hysteresis and rate limit"]
    TBL --> HYST
    HYST --> CONF{"Valve or refrigerant mode conflict"}
    CONF -->|"yes"| FALL["Conservative single-branch demand"]
    CONF -->|"no"| OUT["Publish loop_priority and arbitrated_demand"]
    FALL --> OUT
    SAFE --> OUT
```

```mermaid
flowchart TD
    IN{"Calibration CRC and variant valid"} -->|"no"| DEF["arbitration_valid false and safe default"]
    IN -->|"yes"| H{"G1 G4 battery or HV constraint"}
    H -->|"yes"| P0["Battery and HV electronics first"]
    H -->|"no"| M{"Operating mode and variant table"}
    M -->|"fast_charge"| P1["Battery cooling then cabin then electronics"]
    M -->|"cold_soak"| P2["Calibrated battery heating versus cabin assist"]
    M -->|"drive_export"| P3["Electronics and inverter cooling before cabin"]
    M -->|"parked"| P4["Shed-limited comfort with battery protection retained"]
    P0 --> OUT["Bounded demand vector and hysteresis"]
    P1 --> OUT
    P2 --> OUT
    P3 --> OUT
    P4 --> OUT
    DEF --> OUT
```

```mermaid
sequenceDiagram
    participant BTH as "ECU-EN-BTHERM"
    participant CTH as "ECU-EN-CTHERM"
    participant ARB as "SWC-EN-TSUP-ARB"
    participant CAP as "SWC-EN-TSUP-CAP"
    participant DER as "SWC-EN-TSUP-DERATE"
    BTH->>ARB: "battery_cooling_demand and hard_constraint"
    CTH->>ARB: "cabin_heat_req"
    ARB->>ARB: "Check freshness and CRC"
    ARB->>CAP: "Request capacity validity for demand vector"
    CAP-->>ARB: "capacity_valid and capacity_est"
    alt "hard constraint or capacity invalid"
        ARB->>DER: "battery protection priority and conservative demand"
    else "valid"
        ARB->>DER: "calibrated priority and arbitrated demand"
    end
```

**MISRA C:2025 / CERT C-oriented unit snippet (SWE.4, illustrative bounded priority-table selection, no dynamic memory, saturated fixed-point capacity check):**

```c
#include "En_TsupTypes.h"
#include "Dem.h"

/* Deterministic mode-dependent priority selection; never overrides G1/G4 hard constraint. */
Tsup_PriorityType Tsup_SelectPriority(const Tsup_ArbInputType *Input,
                                      uint16 CalCrcOk,
                                      uint32 CapacityEst)
{
    Tsup_PriorityType priority = TSUP_PRIO_CONSERVATIVE;

    if ((Input == NULL_PTR) || (CalCrcOk == 0U)) {
        (void)Dem_SetEventStatus(TSUP_DEM_CAL_CRC, DEM_EVENT_STATUS_FAILED);
        return TSUP_PRIO_CONSERVATIVE;
    }
    if ((Input->G1HardConstraint != FALSE) || (CapacityEst < TSUP_MIN_CAPACITY)) {
        priority = TSUP_PRIO_BATTERY_HV;
    } else {
        switch (Input->Mode) {
        case TSUP_MODE_FAST_CHARGE:
            priority = TSUP_PRIO_BATT_CABIN_ELEC;
            break;
        case TSUP_MODE_COLD_SOAK:
            priority = TSUP_PRIO_CALIBRATED_COLD;
            break;
        case TSUP_MODE_DRIVE_EXPORT:
            priority = TSUP_PRIO_ELEC_CABIN;
            break;
        default:
            priority = TSUP_PRIO_CONSERVATIVE;
            break;
        }
    }
    return priority;
}
```

### 6.2 `SWC-EN-TSUP-CAP` — Capacity Estimation and Sensor Plausibility

**Responsibility:** estimates available cooling/heating capacity from `coolant_flow`, `refrig_p`, compressor acknowledgement, inlet/outlet temperatures and pump/valve status, and invalidates capacity when corroborating evidence is missing or contradictory. AUTOSAR AP ASIL-B *(illustrative)*. **Interface contract:** `coolant_flow_valid`, `pump_rpm`, `valve_pos`, `comp_rpm`, `refrig_p`, `hp_mode_ack`; `capacity_est`, `capacity_valid` to `SWC-EN-TSUP-ARB`.

```mermaid
flowchart TD
    IN["Thermal telemetry and actuator acknowledgement"] --> RNG{"Ranges and freshness OK"}
    RNG -->|"no"| INVALID["capacity_valid false and Dem plausibility event"]
    RNG -->|"yes"| COR{"Flow corroborated by duty current and dT"}
    COR -->|"no"| INVALID
    COR -->|"yes"| ACK{"Compressor and valve ack agree"}
    ACK -->|"no"| INVALID
    ACK -->|"yes"| EST["Bounded fixed-point capacity estimate"]
    EST --> OUT["capacity_est and capacity_valid true"]
```

```mermaid
flowchart TD
    Q{"coolant_flow_valid"} -->|"no"| LOW["Conservative capacity floor only"]
    Q -->|"yes"| H{"Flow within calibrated band"}
    H -->|"no"| LOW
    H -->|"yes"| P{"Refrigerant pressure and compressor ack OK"}
    P -->|"no"| LOW
    P -->|"yes"| N["Compute capacity with fixed-point bounds"]
    N --> S{"Estimate increases beyond rate limit"}
    S -->|"yes"| CAP["Limit increase to calibrated rate"]
    S -->|"no"| OUT["Publish capacity_est"]
    CAP --> OUT
    LOW --> OUT
```

```mermaid
sequenceDiagram
    participant COOLP as "ECU-EN-COOLP"
    participant HEAT as "ECU-EN-HEAT"
    participant CAP as "SWC-EN-TSUP-CAP"
    participant ARB as "SWC-EN-TSUP-ARB"
    COOLP->>CAP: "coolant_flow coolant_flow_valid pump_rpm valve_pos"
    HEAT->>CAP: "comp_rpm refrig_p hp_mode_ack"
    CAP->>CAP: "Cross-check duty flow and dT plausibility"
    alt "plausible"
        CAP->>ARB: "capacity_est and capacity_valid = TRUE"
    else "contradictory"
        CAP->>ARB: "capacity_valid = FALSE and conservative floor"
    end
```

### 6.3 `SWC-EN-TSUP-DERATE` — Ceiling Computation, Hysteresis and Broadcast

**Responsibility:** converts arbitrated demand and capacity estimate into bounded `ptc_duty_ceiling`, `comp_rpm_limit`, `flow_req` and `derate_ceiling`, applies hysteresis and rate limits, and publishes E2E-protected outputs to zone actuators while authorizing local fallback on arbitration loss. AUTOSAR AP ASIL-B *(illustrative)*. **Interface contract:** `loop_priority`, `capacity_est`, `shed_level`, `cal_crc`; output SOME/IP and CAN FD signal groups with E2E.

```mermaid
flowchart TD
    IN["Priority capacity shed level"] --> V{"cal_crc and arbitration_valid"}
    V -->|"no"| SAFE["arbitration_valid false conservative ceilings local fallback"]
    V -->|"yes"| CAP{"capacity_valid"}
    CAP -->|"no"| SAFE
    CAP -->|"yes"| TBL["Compute base ceilings from calibrated table"]
    TBL --> SHED["Apply shed_level and coolant derate point"]
    SHED --> HYST["Hysteresis and rate limit"]
    HYST --> OUT["Broadcast loop_priority ptc_duty_ceiling comp_rpm_limit flow_req derate_ceiling"]
    SAFE --> OUT
```

```mermaid
flowchart TD
    CHG{"Ceiling change requested"} -->|"no"| HOLD["Hold last valid ceilings"]
    CHG -->|"yes"| VAL{"Demand and capacity valid"}
    VAL -->|"no"| DOWN["Step down to conservative ceiling"]
    VAL -->|"yes"| DIR{"Increase or decrease"}
    DIR -->|"increase"| RATE["Rate-limited increase with hysteresis"]
    DIR -->|"decrease"| FAST["Fast decrease within FTTI"]
    RATE --> OUT["E2E-protected ceiling broadcast"]
    FAST --> OUT
    DOWN --> OUT
    HOLD --> OUT
```

```mermaid
sequenceDiagram
    participant ARB as "SWC-EN-TSUP-ARB"
    participant CAP as "SWC-EN-TSUP-CAP"
    participant DER as "SWC-EN-TSUP-DERATE"
    participant CTH as "ECU-EN-CTHERM"
    participant HEAT as "ECU-EN-HEAT"
    participant COOLP as "ECU-EN-COOLP"
    ARB->>DER: "loop_priority and arbitrated_demand"
    CAP->>DER: "capacity_est capacity_valid"
    DER->>DER: "Apply shed and calibrated derate hysteresis"
    alt "invalid capacity or CRC"
        DER->>CTH: "ptc_duty_ceiling = conservative"
        DER->>HEAT: "comp_rpm_limit = conservative"
        DER->>COOLP: "flow_req = battery_protection_min"
    else "valid"
        DER->>CTH: "ptc_duty_ceiling and loop_priority"
        DER->>HEAT: "comp_rpm_limit valve_req"
        DER->>COOLP: "flow_req valve_target"
    end
```

### 6.4 `SWC-EN-TSUP-DIAG` — Diagnostics, UDS, Configuration and Security

**Responsibility:** owns Dem/FiM reporting, UDS `0x19`/`0x22`/`0x27`/`0x29`/`0x31`/`0x2E` handling, authentication rate limiting and CRC-checked priority/derate calibration storage; never bypasses derate limits. AUTOSAR AP QM + SEC partition *(illustrative)*. **Interface contract:** Dcm callbacks over DoIP, Dem event IDs, NvM blocks with CRC and monotonic version, HSM challenge-response.

```mermaid
flowchart TD
    REQ["UDS request"] --> SVC{"Service ID"}
    SVC -->|"0x19 0x22"| READ["Read DTC or DID snapshot"]
    SVC -->|"0x31 0x2E"| AUTH{"0x29 Authentication passed"}
    AUTH -->|"no"| NRC["NRC 0x33 and security event log"]
    AUTH -->|"yes"| INTERLOCK{"No active thermal conflict"}
    INTERLOCK -->|"no"| NRC
    INTERLOCK -->|"yes"| FWD["Forward bounded test or CRC-checked calibration via RTE"]
    SVC -->|"0x27"| LEG["Legacy SecurityAccess rate-limited"]
    READ --> RESP["Dcm response"]
    NRC --> RESP
    FWD --> RESP
    LEG --> RESP
```

```mermaid
flowchart TD
    BOOT["NvM priority and derate tables load"] --> CRC{"CRC and variant match"}
    CRC -->|"no"| FAIL["config DTC arbitration_valid false conservative ceilings"]
    CRC -->|"yes"| RX{"UN R156 RXSWIN verified and not downgraded"}
    RX -->|"no"| FAIL
    RX -->|"yes"| OK["Publish calibration to ARB and DER"]
```

```mermaid
sequenceDiagram
    participant TST as "Diagnostic tester"
    participant DCM as "Dcm over DoIP"
    participant DIAG as "SWC-EN-TSUP-DIAG"
    participant HSM as "HSM challenge response"
    participant ARB as "SWC-EN-TSUP-ARB"
    TST->>DCM: "0x29 Authentication request"
    DCM->>DIAG: "Authenticate"
    DIAG->>HSM: "Verify challenge response"
    HSM-->>DIAG: "Authenticated or failed"
    alt "authenticated"
        TST->>DCM: "0x31 bounded arbitration self-test"
        DCM->>DIAG: "Routine start with actuators isolated"
        DIAG->>ARB: "Interlock-checked test vector"
        ARB-->>DIAG: "Priority and ceiling result"
        DIAG-->>DCM: "Routine result"
    else "failed"
        DIAG-->>DCM: "NRC 0x33 and rate-limit timer"
    end
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values, priority tables and derate points below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-TSUP-01` | Conflicting thermal demands or valve/refrigerant mode contradiction | `SWC-EN-TSUP-ARB` | Single conservative branch demand, `loop_priority` battery protection | `0x19`, `0x22` DID `F5A1` | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-02` | Capacity estimate invalid / sensor plausibility discrepancy | `SWC-EN-TSUP-CAP` | `capacity_valid = FALSE`, conservative derate ceilings | `0x19`, `0x22` DID `F5A2` | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-03` | `coolant_flow_valid = FALSE` or compressor acknowledgement timeout | `SWC-EN-TSUP-CAP` | Conservative ceilings and local actuator fallback | `0x19`, `0x22` DID `F5A3` | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-04` | SOME/IP / CAN FD E2E CRC, counter or timeout error | `SWC-EN-TSUP-ARB` / `DERATE` | Exclude stale demand, `arbitration_valid = FALSE` if persistent | `0x19`, `0x22` DID `F5A4` | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-05` | `ECU-EN-PWR` `shed_level` loss or mapping error | `SWC-EN-TSUP-DERATE` | Apply conservative parked ceiling | `0x19`, `0x22` DID `F5A4` | QM / ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-06` | Priority/derate calibration CRC invalid or RXSWIN downgrade | `SWC-EN-TSUP-DIAG` | Disable permissive ceilings, authorize local fallback | `0x19`, `0x2E`, `0x22` | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-07` | Diagnostic authentication failure / calibration bypass attempt | `SWC-EN-TSUP-DIAG` | NRC `0x33`, security-event log, lock timer | `0x29`, `0x27`, `0x19` | SEC |
| `DTC-EN-TSUP-08` | gPTP timebase fault affecting freshness validation | `SWC-EN-TSUP-CAP` | Exclude timestamped telemetry, conservative ceilings | `0x19`, `0x22` DID `F5A3` | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-09` | HPC partition reset or crash during active arbitration | `SWC-EN-TSUP-DERATE` | Output inactive; zones hold last valid conservative local fallback | `0x19` + extended data | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-10` | Ceiling oscillation or repeated hysteresis boundary crossings | `SWC-EN-TSUP-DERATE` | Latch widened hysteresis band *(assumption)* until key cycle | `0x19`, `0x31` arbitration self-test | QM / ASIL-B *(illustrative)* |

**Open calibration items:** (1) OEM HARA/TARA to confirm ASIL-B *(illustrative)* and FTTI < 100 ms *(illustrative)*; (2) variant-specific priority tables, capacity coefficient sets and derate hysteresis flagged *G-D6-07* in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md); (3) coolant mixture, refrigerant type and 65 °C derate point *(illustrative)*; (4) SOME/IP service IDs, E2E profiles, DataIDs and SecOC freshness values *(illustrative)*; (5) `ECU-EN-PWR` shed-level mapping and critical battery-protection exemption; (6) numeric DTC/DID/RID allocation.

---

## Reality Cross-Check

1. **Arbitration topology is supported, universal priority is not.** [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) documents production/near-production ITMS coupling refrigerant and coolant loops through multi-port valves (including a 14-way valve study), R290 prototype figures of ≈11 kW cooling / ≈16 kW heating, CO2 valve/compressor coordination improving COP by up to 10%, and battery-loop flow comparisons with 2.5 L/min as a balanced point ([14-way valve ITMS](https://www.mdpi.com/1996-1073/17/22/5729), [CO2 HP study](https://www.sciencedirect.com/science/article/pii/S0196890424002401), [R290 BTMS flow study](https://www.sciencedirect.com/science/article/pii/S0017931024009955), accessed 2026-12-26). *G-D6-07* explicitly flags that 01c's battery > HV electronics > cabin > solar priority and 65 °C derate point are *(assumption)* / *(illustrative)* and mode-dependent: in cold soak, battery heating may outrank cabin heating. Section 6.1 therefore uses a calibrated mode-dependent table with G1/G4 hard constraints rather than a fixed global order.
2. **Distributed autonomy is mandatory.** Because multi-port valve contention can isolate a critical cooling branch if HPC arbitration stalls, [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) requires local actuator fallback when SOME/IP arbitration is unavailable. Section 1.2 and `REQ-EN-TSUP-SAF-02` place that fallback in `ECU-EN-COOLP` / `ECU-EN-CTHERM` / `ECU-EN-HEAT` and make `arbitration_valid = FALSE` an explicit output.
3. **ISO 26262 scope and G3 placement.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) excludes fire, heat and energy-release hazards unless directly caused by malfunctioning E/E behaviour. An E/E arbitration fault that denies battery cooling is in scope, whereas passive coolant or refrigerant chemistry hazards belong to other standards. The G3 HPC partition cannot replace G1/G4 independent thermal and HV safety; §3.3 and §3.7 enforce this boundary.
4. **SOTIF consideration for capacity estimation.** [ISO 21448:2022](https://www.iso.org/standard/89949.html) (accessed 2026-12-26) addresses hazards from insufficient specification or performance limitations of intended functionality without fault. `SWC-EN-TSUP-CAP` estimates heat-rejection capacity from imperfect sensors and models; if predictive thermal control is used, SOTIF analysis must cover estimation-insufficiency scenarios (e.g. low-flow misclassification or unexpected ambient/altitude conditions), marked as *(assumption)* until the algorithm is specified.
5. **E2E limits.** [AUTOSAR CP SWS E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26) does not guarantee data actuality and cannot call Dem/DET; `SWC-EN-TSUP-ARB` and `SWC-EN-TSUP-DERATE` implement freshness checks, conservative fallbacks and Dem reporting explicitly.
6. **EMC and software-update scope.** UN R10 07 series (EUR-Lex 2026/2583) charging-mode grid coupling and radiated immunity must be qualified with heat-pump and charging modes active ([EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26). Priority/derate calibration changes are software updates under UN R156 01 series and require RXSWIN-bound regression over the full thermal mode matrix.

---

## References

- ISO 26262-3:2018 — Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (coexistence criteria): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/89949.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` SecurityAccess, `0x29` Authentication): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- ISO 13400 — Diagnostic communication over Internet Protocol (DoIP): https://www.iso.org/standard/86186.html (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- ISO 16750-4:2023 — Environmental conditions and testing — Part 4: Climatic loads: https://www.iso.org/standard/77580.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (in force 2026-06-04), Software Updates Management System and RXSWIN: https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of Diagnostic Event Manager (Dem): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- AUTOSAR R26-11 — Overview of Functional Safety Measures in AUTOSAR: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf (accessed 2026-12-26)
- Public integrated thermal management study with 14-way valve — https://www.mdpi.com/1996-1073/17/22/5729 (accessed 2026-12-26)
- Public SAE integrated thermal management review — https://saemobilus.sae.org/papers/review-integrated-thermal-management-systems-electric-vehicles-2024-28-0227 (accessed 2026-12-26)
- Public R290 heat-pump / battery thermal management flow study — https://www.sciencedirect.com/science/article/pii/S0017931024009955 (accessed 2026-12-26)
- Public CO2 heat-pump coordinated valve/compressor study — https://www.sciencedirect.com/science/article/pii/S0196890424002401 (accessed 2026-12-26)
- [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) and [D6 domain V-Model](../domains/06-energy-charging-thermal.md) (accessed 2026-12-26)

