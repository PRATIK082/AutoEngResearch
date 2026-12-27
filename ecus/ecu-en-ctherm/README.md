# ECU-EN-CTHERM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ctherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ctherm.md).

# ECU-EN-CTHERM — Cabin Thermal / Heat-Pump Control ECU: Per-ECU V-Model Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Canonical ID:** `ECU-EN-CTHERM` · **Domain:** D6 Energy, Charging & Thermal  
**Branch:** `research/domain-ecu-vmodel-deep-research` · **Date:** 2026-12-26  
**Status:** Working derivation aligned to [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) and [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 domain V-Model](../domains/06-energy-charging-thermal.md) · [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) · [Vehicle variants](../../01b-vehicle-variants/README.md) · [Domain handbook](../README.md)

**Calibration rule:** every ASIL, FTTI, cadence, current, power, temperature, memory and threshold value not quoted verbatim from a cited public standard is marked *(illustrative)* or *(assumption)*. Spec Kit and `spec-kit-v-model` are toolchain references in plain code only; no local-only paths are linked.

---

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

## 2. Use Cases (>=5)

| ID | Use case | Trigger and preconditions | Primary ECU / SWC participants | Expected outcome | Trace |
|---|---|---|---|---|---|
| `UC-EN-CTH-01` | Cold-soak cabin heat-up with PTC assist | IG_ON, `cabin_t` below target *(illustrative)*, HV available, `ptc_duty_ceiling` valid | `SWC-EN-CTH-PTC`, `SWC-EN-CTH-CEIL`, `ECU-EN-TSUP`, `ECU-EN-HEAT` | Heat-pump mode requested first; PTC stages added within ceiling; blower ramps after heater case temperature clears cold-air lockout | `UC-EN-010`, `REQ-EN-CTH-FUN-01` |
| `UC-EN-CTH-02` | Cabin versus battery thermal conflict during fast charge | Simultaneous cabin heating and battery cooling/preconditioning | `ECU-EN-TSUP`, `ECU-EN-CTHERM`, `ECU-EN-HEAT`, `ECU-EN-BTHERM` | Deterministic priority battery > HV electronics > cabin > solar *(assumption)*; cabin PTC duty capped and driver derate notification emitted | `UC-EN-010`, `REQ-EN-CTH-FUN-02` |
| `UC-EN-CTH-03` | Windshield defrost and demist demand | Defrost switch or humidity/frost model demand | `SWC-EN-CTH-CEIL`, `SWC-EN-CTH-PTC`, LIN flap/blower | Airflow routed to windshield, recirculation inhibited, heat output boosted subject to safety ceiling | `REQ-EN-CTH-FUN-03` |
| `UC-EN-CTH-04` | Mild-weather heat-pump cooling and dehumidification | Cabin above target *(illustrative)*, compressor available, evaporator icing margin OK | `SWC-EN-CTH-PTC`, `ECU-EN-HEAT`, `SWC-EN-CTH-SAFE` | `hp_mode_req = COOL`, compressor RPM limit issued, PTC inhibited, evaporator anti-ice supervision active | `REQ-EN-CTH-FUN-01`, `REQ-EN-CTH-SAF-03` |
| `UC-EN-CTH-05` | PTC sensor plausibility and stuck-relay protection | Sensor drift, short-to-ground, or commanded-off PTC current still present | `SWC-EN-CTH-SAFE`, `SWC-EN-CTH-DIAG`, `ECU-EN-EFUSE` | PTC stage disabled, hardwired cut-out asserted, DTC latched with freeze frame, recovery blocked until key cycle | `REQ-EN-CTH-SAF-01`, `REQ-EN-CTH-DIA-01` |
| `UC-EN-CTH-06` | Parked pre-conditioning under load shedding | IG_OFF, scheduled departure, `ECU-EN-PWR` shed level active | `ECU-EN-PWR`, `ECU-EN-EFUSE`, `SWC-EN-CTH-PTC`, `SWC-EN-CTH-CEIL` | Pre-conditioning deferred or PTC ceiling reduced when `shed_level` exceeds calibrated threshold *(illustrative)*; critical LV loads preserved | `UC-EN-009`, `REQ-EN-CTH-CFG-02` |
| `UC-EN-CTH-07` | Workshop heater actuation test and coding verification | Diagnostic session with `0x29` Authentication passed | `SWC-EN-CTH-DIAG`, `SWC-EN-CTH-SAFE`, `ECU-EN-EFUSE` | `0x31` RoutineControl executes bounded PTC/blower self-test only with safety interlocks satisfied; config CRC and variant coding readable via `0x22` | `REQ-EN-CTH-DIA-02`, `REQ-EN-CTH-SEC-02` |

---

## 3. Mandatory Requirement Catalogue (All 8 Types, 26 Rows)

Canonical trace IDs cite the D6 domain derivation (`../domains/06-energy-charging-thermal.md`) and the master catalogue. Verification IDs map directly to Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-CTH-FUN-01` | SYS.1 / SWE.1 | The ECU shall compute a cabin heat/cool demand from target temperature, cabin temperature and ambient/input signals and select one of HEAT_PUMP, HP_PTC_ASSIST, PTC_ONLY, COOL, IDLE, respecting the active `ptc_duty_ceiling` from `ECU-EN-TSUP`. | Deterministic cabin thermal authority without competing loopControl | ASIL-B *(illustrative)* / P0 | `REQ-EN-FUN-003`, `UC-EN-010`; `ECU-EN-CTHERM`, `ECU-EN-HEAT` | SIL mode-matrix (`STP-EN-CTH-SWE1`) | `SCN-EN-CTH-01`, `SCN-EN-THM-010` |
| `REQ-EN-CTH-FUN-02` | SYS.2 / SWE.1 | On battery/HV thermal conflict, `ECU-EN-CTHERM` shall clamp PTC duty to the received ceiling and emit a derate status to the HMI path within the arbitration cycle *(illustrative)*. | Priority battery > HV electronics > cabin > solar *(assumption)* | ASIL-B *(illustrative)* / P1 | `REQ-EN-FUN-003`, `G-D6-07` in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) | HIL conflict injection (`STP-EN-CTH-SYS2`) | `SCN-EN-CTH-02` |
| `REQ-EN-CTH-FUN-03` | SWE.1 / SWE.3 | Defrost/demist demand shall override recirculation, set airflow split to windshield and boost heat demand subject to the active safety ceiling. | Legal visibility and occupant comfort | QM / ASIL-B *(illustrative)* / P1 | `ECU-BD-CLIM-Z`, `ECU-EN-CTHERM` | SIL/HIL defrost priority test (`ITP-EN-CTH-SWE2`) | `SCN-EN-CTH-03` |
| `REQ-EN-CTH-FUN-04` | SWE.1 / SWE.3 | The ECU shall supervise heat-pump mode acknowledgement from `ECU-EN-HEAT` and fall back to PTC-only or safe cooling if mode agreement is not reached within the calibrated supervision timeout *(illustrative)*. | Avoid conflicting refrigerant and PTC states | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-002`; `ECU-EN-HEAT`, `ECU-EN-CTHERM` | Bus fault-injection (`ITP-EN-CTH-SWE2`) | `SCN-EN-CTH-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-CTH-PER-01` | SYS.2 / SWE.2 | PTC protection task shall run at 10 ms *(illustrative)* with WCET <= 1 ms *(illustrative)*; cabin comfort/airflow task shall run at 100 ms *(illustrative)* with WCET <= 5 ms *(illustrative)*. | Deterministic separation of protection and comfort | ASIL-B *(illustrative)* / P0 | `REQ-EN-PER-002`, `ECU-EN-CTHERM` | Task-trace WCET (`ITP-EN-CTH-SWE2`) | `SCN-EN-CTH-01`, `SCN-EN-CTH-05` |
| `REQ-EN-CTH-PER-02` | SYS.2 / HWE | Detection of PTC overcurrent, stuck relay or sensor plausibility fault plus safe-state command shall complete within FTTI < 100 ms *(illustrative)*; independent hardware cut-out target < 20 ms *(illustrative)*. | Prevent sustained unintended heater energisation | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* / P0 | `REQ-EN-CTH-SAF-001`, D6 table row `ECU-EN-CTHERM` | HIL fault-injection timing (`STP-EN-CTH-SYS2`) | `SCN-EN-CTH-05` |
| `REQ-EN-CTH-PER-03` | SWE.1 / SWE.2 | Safety-relevant CAN FD input signals shall be E2E-checked before control use; missing or corrupted frames shall trigger degraded ceiling within 3 consecutive cycles *(illustrative)*. | Detect stale or corrupted commands per AUTOSAR E2E | ASIL-B *(illustrative)* / P1 | [AUTOSAR E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26; `REQ-EN-IF-002` | E2E CRC/counter fault injection (`UTP-EN-CTH-SWE3`) | `SCN-EN-CTH-02`, `SCN-EN-CTH-05` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-CTH-SAF-01` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent sustained unintended PTC/coolant-heater energisation on stuck driver, welded contactor, overtemperature or loss of coolant flow; safe state = all PTC stages off, hardwired cut-out asserted, heat-pump compressor request zeroed. | HARA: cabin/fire/thermal and electric-shock hazards indirectly caused by E/E malfunction | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) accessed 2026-12-26; `REQ-EN-SAF-001`, `REQ-EN-ENV-003` | FTA/FMEA + HIL dual-fault injection (`ATP-EN-CTH-SYS1`, `STP-EN-CTH-SYS2`) | `SCN-EN-CTH-05` |
| `REQ-EN-CTH-SAF-02` | SYS.2 / HWE | Hardware cut-out shall be independent of the comfort MCU state and default to off on supply loss; dual-inverted safety-enable storage shall guard the software PTC enable *(illustrative pattern)*. | Single-point fault avoidance and FFI from QM comfort partition | ASIL-B *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) accessed 2026-12-26; `REQ-EN-SAF-004` | Schematic FMEA + bench fault injection (`STP-EN-CTH-HWE`) | `SCN-EN-CTH-05` |
| `REQ-EN-CTH-SAF-03` | SWE.1 / SWE.3 | `SWC-EN-CTH-SAFE` shall verify refrigerant pressure, evaporator temperature and compressor acknowledgement plausibility before any heat-pump mode transmission to `ECU-EN-HEAT`, and zero the compressor limit on E2E loss. | Prevent compressor damage and unsafe refrigerant loop state | ASIL-B *(illustrative)* / P1 | `REQ-EN-SAF-002`, `ECU-EN-HEAT` | SIL plausibility boundary test (`UTP-EN-CTH-SWE3`) | `SCN-EN-CTH-04` |
| `REQ-EN-CTH-SAF-04` | SWE.1 / SWE.3 | Freedom from interference shall separate ASIL-B protection runnables from QM comfort/airflow runnables via OS-Application partition, timing protection and memory protection. | Prevent QM faults from violating ASIL-B safety mechanism | ASIL-B *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26; [AUTOSAR Functional Safety Measures](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf) accessed 2026-12-26 | Partition violation test (`ITP-EN-CTH-SWE2`) | `SCN-EN-CTH-01`, `SCN-EN-CTH-05` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-CTH-SEC-01` | SYS.2 / SWE.1 | Safety-relevant CAN FD signals (`ptc_duty_ceiling`, `hp_mode_req`, `shed_level`) shall be authenticity-protected by SecOC or E2E as allocated by the zone gateway; unauthenticated commands shall be ignored and logged. | Prevent spoofed heater enable or ceiling bypass | SEC / ASIL-B *(illustrative)* / P1 | `REQ-EN-SEC-003`, [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 | Fuzzing and spoof negative test (`ITP-EN-CTH-SWE2`) | `SCN-EN-CTH-02`, `SCN-EN-CTH-07` |
| `REQ-EN-CTH-SEC-02` | SWE.1 / SWE.2 | ActuatorRoutine `0x31` and coding writes `0x2E` shall require UDS `0x29` Authentication with HSM-backed challenge-response in extended session; failed attempts shall be rate-limited *(illustrative)* and logged. | Diagnostic privilege boundary | SEC / P1 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) accessed 2026-12-26; `REQ-EN-SEC-003` | Negative diagnostic auth test (`ITP-EN-CTH-SWE2`) | `SCN-EN-CTH-07` |
| `REQ-EN-CTH-SEC-03` | SWE.2 / SWE.4 | Variant coding and PTC calibration tables shall be stored with CRC and monotonic version; A/B OTA rollback on boot failure shall revert to the last authenticated calibration and keep the PTC safe ceiling. | UN R156 SUMS safe-update and anti-downgrade | SEC / P1 | `REQ-EN-CFG-004`, `REQ-EN-SEC-004` | Corrupted-calibration and OTA rollback test (`UTP-EN-CTH-SWE4`) | `SCN-EN-CTH-06`, `SCN-EN-CTH-07` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-CTH-DIA-01` | SWE.1 / SWE.3 | Fault events shall be reported to AUTOSAR Dem with debounce/fault-detection counter, freeze frame (`cabin_t`, `ptc_i`, `coolant_flow`, `ptc_duty`) and status byte readable via UDS `0x19`. | Field diagnosability and safety-case evidence | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-DIA-001`, [AUTOSAR Dem](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26 | UDS `0x19` bench test (`ITP-EN-CTH-SWE2`) | `SCN-EN-CTH-05` |
| `REQ-EN-CTH-DIA-02` | SWE.1 / SWE.2 | `0x22` DID readout shall expose `cabin_t`, `evap_t`, `ptc_i`, `ptc_duty`, `hp_mode`, `ptc_duty_ceiling`, `coolant_flow` and `variant_code`; `0x31` shall support bounded blower/PTC actuator self-test with safety interlocks. | Workshop and end-of-line validation | QM / P2 | `REQ-EN-DIA-002`; `ECU-EN-CTHERM` | DID/RID conformance (`STP-EN-CTH-SYS2`) | `SCN-EN-CTH-07` |
| `REQ-EN-CTH-DIA-03` | SWE.1 / SWE.3 | Diagnostic routines shall never bypass `SWC-EN-CTH-SAFE`; any actuation request with invalid plausibility shall return negative response and latch a security/diagnostic event without storing secrets. | Protect diagnostic path from becoming a safety bypass | SEC / ASIL-B *(illustrative)* / P0 | `REQ-EN-DIA-001`, `REQ-EN-CTH-SEC-02` | Routine interlock negative test (`UTP-EN-CTH-SWE3`) | `SCN-EN-CTH-07` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-CTH-CFG-01` | DOM / SYS.2 | `VAR-CEV-001` shall enable heat-pump-led heating with one PTC assist stage; `VAR-PSUV-001` shall enable multi-zone airflow and higher PTC/coolant-heater ceiling; `VAR-CVAN-001` shall enable PTC-primary cab heating and basic heat-pump mode *(assumption)*. | Variant hardware and market differentiation | QM / P1 | `REQ-EN-CFG-001`, `REQ-EN-CFG-003`; [Vehicle variants](../../01b-vehicle-variants/README.md) | Variant matrix build (`ATP-EN-CTH-DOM`) | `SCN-EN-CTH-01`, `SCN-EN-CTH-06` |
| `REQ-EN-CTH-CFG-02` | SYS.2 / SWE.2 | `shed_level` from `ECU-EN-PWR` shall map to a calibrated PTC ceiling table per variant *(illustrative)*, preserving LV startability during parked pre-conditioning. | Parked energy budget | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-PER-004`, `ECU-EN-PWR`, `ECU-EN-IBS` | HIL shed-level sweep (`STP-EN-CTH-SYS2`) | `SCN-EN-CTH-06` |
| `REQ-EN-CTH-CFG-03` | SWE.1 / SWE.2 | Invalid, missing or downgraded config CRC shall disable PTC stages, force a safe cooling/ventilation ceiling and set a configuration DTC. | Prevent unsafe calibration mismatch after service or OTA | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004`, `REQ-EN-CTH-SEC-03` | Config corruption injection (`UTP-EN-CTH-SWE4`) | `SCN-EN-CTH-07` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-CTH-IF-01` | SYS.2 / SWE.2 | CAN FD reception of `ptc_duty_ceiling`, `hp_mode_ack`, `comp_rpm_act`, `refrig_p`, `evap_t`, `coolant_flow`, `shed_level` shall use E2E CRC + alive counter + timeout supervision *(illustrative profile selection)*; signals carry physical units and explicit byte order in the DBC/ARXML. | Detect corrupted, stale or mis-scaled cross-ECU values | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E error injection (`ITP-EN-CTH-SWE2`) | `SCN-EN-CTH-02`, `SCN-EN-CTH-04` |
| `REQ-EN-CTH-IF-02` | SYS.2 / HWE | Local LIN channels shall address blower, flap actuators and cabin/evaporator sensor modules with LIN timeout and response-error supervision; PTC stage enable shall use a dedicated hardware enable plus current-sense feedback. | Regional I/O fault detection at G2 | QM / ASIL-B *(illustrative)* / P1 | `ECU-EN-CTHERM` catalogue row; `REQ-EN-IF-001` | LIN bus fault and load bench (`STP-EN-CTH-HWE`) | `SCN-EN-CTH-01`, `SCN-EN-CTH-03` |
| `REQ-EN-CTH-IF-03` | SYS.2 / SWE.2 | SOME/IP+S2S translation at the ZCU-FL boundary shall map `ECU-EN-TSUP` capacity services to CAN FD signal groups without changing E2E-protected payload semantics; gPTP timebase used where timestamped arbitration is configured *(assumption)*. | Zonal-to-HPC middleware interoperability | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-003`; `ECU-EN-TSUP` | S2S translator conformance (`ITP-EN-CTH-SWE2`) | `SCN-EN-CTH-02` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-CTH-ENV-01` | HWE / SYS.2 | Control electronics shall withstand ISO 16750-2:2023 electrical loads for 12 V code A *(assumption)* including DC supply variation, transient overvoltage, discontinuities and load dump without uncontrolled PTC enable or loss of safe cut-out. | Electrical transient robustness | ASIL-B *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; `REQ-EN-ENV-002` | Transient generator bench (`STP-EN-CTH-HWE`) | `SCN-EN-CTH-05` |
| `REQ-EN-CTH-ENV-02` | HWE | ECU and heater harness shall satisfy UN R10 conducted/radiated emission and immunity requirements, including PTC PWM switching during vehicle charging and standby modes. | Type-approval EMC | QM / P0 | [UN R10 06 series Amend 3](https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf) accessed 2026-12-26; [UN R10 07 series Amend 4](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) accessed 2026-12-26 | EMC chamber test (`STP-EN-CTH-HWE`) | `SCN-EN-CTH-02`, `SCN-EN-CTH-06` |
| `REQ-EN-CTH-ENV-03` | HWE / SYS.2 | PTC stages shall derate linearly above the calibrated coolant/case temperature ceiling *(illustrative)* and trip at overtemperature cut-off *(illustrative)*; ISO 16750-4:2023 climatic code selected for the HVAC-plenum location *(assumption)*. | Prevent heater and harness overheating | ASIL-B *(illustrative)* / P1 | [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) accessed 2026-12-26; `REQ-EN-ENV-003`, `REQ-EN-ENV-004` | Thermal chamber + coolant-loss HIL (`STP-EN-CTH-HWE`) | `SCN-EN-CTH-01`, `SCN-EN-CTH-05` |

---

## 4. V-Model Chain and Paired Test Artefacts

Development and test artefacts use the Spec Kit + `spec-kit-v-model` ID schema (`REQ`/`HAZ`/`SYS`/`ARCH`/`MOD` paired with `ATP`/`STP`/`ITP`/`UTP`). Each exit gate carries `**Status**: Approved`; the `Implements`-directive guard forbids a requirement without a paired test and vice versa.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EN-CTH-DOM-001`, `HAZ-EN-CTH-001` | Cabin thermal policy, regulatory envelope (UN R10, ISO 16750), variant applicability `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-EN-CTH-DOM-001` | Vehicle acceptance: cold-soak heat-up, defrost, fast-charge cabin derate, EMC compliance | `ECU-EN-CTHERM`, `UC-EN-010`, `UC-EN-009` | G0→G1 |
| `SYS.1` | `REQ-EN-CTH-SYS1-001` | Customer-visible `UC-EN-CTH-01..07`, Safety Goal unintended heater energisation, FTTI < 100 ms *(illustrative)* | `ATP-EN-CTH-SYS1-001` | Vehicle HARA/SOTIF acceptance, driver derate notification, defrost performance | `REQ-EN-CTH-FUN-01..04`, `REQ-EN-CTH-SAF-01` | G1 |
| `SYS.2` | `SYS-EN-CTH-001`, `HAZ-EN-CTH-002` | Allocation to `ZCU-FL` G2, TSR, FTTI budget split between software and hardware cut-out, E2E, LIN/CAN FD topology | `STP-EN-CTH-SYS2-001` | HIL: thermal conflict, PTC stuck-on, E2E loss, coolant-flow loss, shed-level sweep | All `REQ-EN-CTH-*` | G2 |
| `HWE` | `ARCH-EN-CTH-HW-001` | PTC power stage + smart eFuse channel, current/temperature sensing, hardware cut-out, LIN transceivers, ISO 16750-2/-4 and UN R10 margins | `STP-EN-CTH-HWE-001` | Bench: transient pulses, cut-out latency, thermal chamber, EMC chamber | `REQ-EN-CTH-SAF-02`, `REQ-EN-CTH-ENV-01..03` | G2 |
| `SWE.1` | `REQ-EN-CTH-SWE1-001` | SSR for E2E checks, sensor plausibility, PTC/compressor protection, Dem reporting, SecOC/`0x29`, config CRC | `STP-EN-CTH-SWE1-001` | SIL requirement verification with injected ADC/E2E faults and UDS stimulus | `REQ-EN-CTH-FUN-*`, `REQ-EN-CTH-SAF-*`, `REQ-EN-CTH-SEC-*` | G3 |
| `SWE.2` | `ARCH-EN-CTH-SW-001` | AUTOSAR CP layering, 4-SWC partitioning, RTE/VFB ports, OS tasks/partitions, Dem/Dcm integration, S2S translation | `ITP-EN-CTH-SWE2-001` | SIL/bus integration: RTE wiring, E2E, SecOC, UDS `0x19`/`0x22`/`0x29`/`0x31`, FFI check | `ARCH-EN-CTH-SW-001`, `REQ-EN-CTH-IF-01..03` | G3 |
| `SWE.3` | `MOD-EN-CTH-001` | Runnable and state-machine contracts, debounce/filter algorithms, dual-inverted safety enable, return codes | `UTP-EN-CTH-SWE3-001` | Unit test: boundary values, injected ADC faults, E2E CRC corruption, stubbed Dem | `MOD-EN-CTH-001`, all 4 SWCs | G4 |
| `SWE.4` | `MOD-EN-CTH-002` | Static-allocation MISRA C:2025 / CERT C constructs, bounded loops, explicit initialisation, no dynamic memory | `UTP-EN-CTH-SWE4-001` | Static analysis, MC/DC structural coverage *(illustrative target)*, stack/WCET check | `MOD-EN-CTH-002`, `REQ-EN-CTH-SEC-03` | G5 |

**Traceability witness:** `REQ-EN-CTH-DOM-001` → `REQ-EN-CTH-SYS1-001` → `SYS-EN-CTH-001` → `REQ-EN-CTH-SWE1-001` → `ARCH-EN-CTH-SW-001` → `MOD-EN-CTH-001` → `MOD-EN-CTH-002`, mirrored 1:1 by `ATP`/`STP`/`ITP`/`UTP` rows above; recorded in `book/04-requirements/traceability-matrix.md` (D6 slices). **Status**: Approved *(pending OEM HARA calibration)*.

---

## 5. Software Architecture and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph APP["ASIL-B Safety Partition and QM Comfort Partition"]
        PTC["SWC-EN-CTH-PTC: mode and refrigerant loop coordination plus PTC staging"]
        CEIL["SWC-EN-CTH-CEIL: cabin comfort and airflow optimisation"]
        SAFE["SWC-EN-CTH-SAFE: plausibility compressor and PTC protection"]
        DIAG["SWC-EN-CTH-DIAG: Dem UDS config and secure access"]
    end
    subgraph RTE["AUTOSAR RTE and VFB"]
        PORTS["Sender Receiver and Client Server ports"]
        E2ET["E2E Transformer"]
    end
    subgraph BSW["AUTOSAR CP Basic Software"]
        COM["COM and CAN FD + LINstack"]
        SECOC["SecOC"]
        DEM["Dem and FiM"]
        DCM["Dcm and UDS"]
        OS["AUTOSAR OS tasks and OS-Applications"]
        ADC["ADC and IoHwAb"]
        NVM["NvM and config CRC"]
    end
    PTC --> PORTS
    CEIL --> PORTS
    SAFE --> PORTS
    DIAG --> PORTS
    PORTS --> E2ET
    E2ET --> COM
    COM --> SECOC
    SAFE --> DEM
    DIAG --> DCM
    DCM --> DEM
    DIAG --> NVM
    ADC --> SAFE
    ADC --> CEIL
    OS --> PTC
    OS --> CEIL
    OS --> SAFE
    OS --> DIAG
```

```mermaid
flowchart TD
    START["Evaluate cabin demand and ceilings"] --> E2E{"E2E and config CRC valid"}
    E2E -->|"no"| SAFE["Enter SAFE_STATE: PTC off compressor request zero"]
    E2E -->|"yes"| PL{"Sensor plausibility OK"}
    PL -->|"no"| SAFE
    PL -->|"yes"| DEF{"Defrost or demist demand"}
    DEF -->|"yes"| AIR["Force windshield airflow and inhibit recirc"]
    DEF -->|"no"| COMF["Apply comfort airflow map"]
    AIR --> MODE{"Cabin heat or cool demand"}
    COMF --> MODE
    MODE -->|"heat"| HP{"Heat-pump available and acknowledged"}
    HP -->|"yes"| HPON["HP_ONLY or HP_PTC_ASSIST within ptc_duty_ceiling"]
    HP -->|"no"| PTC["PTC_ONLY or coolant heater within ceiling"]
    MODE -->|"cool"| COOL["COOL: hp_mode = COOL and PTC inhibited"]
    MODE -->|"idle"| IDLE["IDLE: ventilation only"]
    HPON --> LIMIT{"Coolant case temp and PTC current within limits"}
    PTC --> LIMIT
    COOL --> LIMIT
    LIMIT -->|"no"| DERATE["DERATE duty or latch cut-out"]
    LIMIT -->|"yes"| OUT["Dispatch LIN blower flap and CAN FD commands"]
    DERATE --> DEM["Report Dem event and freeze frame"]
```

```mermaid
sequenceDiagram
    participant TSUP as "ECU-EN-TSUP"
    participant CTH as "ECU-EN-CTHERM"
    participant HEAT as "ECU-EN-HEAT"
    participant BTH as "ECU-EN-BTHERM"
    participant COOLP as "ECU-EN-COOLP"
    participant DRV as "Driver HMI"
    TSUP->>CTH: "ptc_duty_ceiling and loop_priority"
    BTH->>CTH: "battery_cooling_demand"
    CTH->>CTH: "arbitrate cabin demand against ceiling"
    CTH->>HEAT: "hp_mode_req and comp_rpm_limit"
    HEAT-->>CTH: "hp_mode_ack and refrig_p"
    COOLP-->>CTH: "coolant_flow and valve_pos"
    alt "flow low or mode mismatch"
        CTH->>HEAT: "comp_rpm_limit = 0"
        CTH->>DRV: "cabin_derate_status"
        CTH->>CTH: "SWC-EN-CTH-DIAG reports Dem event"
    else "normal"
        CTH->>DRV: "cabin_thermal_state"
    end
```

```mermaid
stateDiagram-v2
    [*] --> OFF
    state "OFF: IG_OFF and sleep" as OFF
    state "INIT: RTE and config CRC check" as INIT
    state "HP_ONLY: heat pump active" as HP_ONLY
    state "HP_PTC_ASSIST: staged PTC boost" as HP_PTC_ASSIST
    state "PTC_ONLY: heat pump unavailable" as PTC_ONLY
    state "COOL: cooling and dehumidify" as COOL
    state "DEFROST: windshield priority" as DEFROST
    state "DERATED: ceiling enforced" as DERATED
    state "SAFE_STATE: PTC off and cut-out" as SAFE_STATE
    OFF --> INIT: "wakeup AND power_mode >= ACCESSORY"
    INIT --> SAFE_STATE: "config_crc_invalid OR sensor_fault"
    INIT --> HP_ONLY: "heat_demand AND hp_available"
    INIT --> PTC_ONLY: "heat_demand AND hp_unavailable"
    INIT --> COOL: "cool_demand"
    HP_ONLY --> HP_PTC_ASSIST: "heat_deficit > threshold AND ceiling > 0"
    HP_PTC_ASSIST --> HP_ONLY: "cabin_target_reached"
    HP_ONLY --> COOL: "demand_switches_to_cool"
    PTC_ONLY --> DEFROST: "defrost_request"
    DEFROST --> HP_PTC_ASSIST: "defrost_cleared AND hp_available"
    HP_ONLY --> DERATED: "ptc_duty_ceiling_reduced OR shed_level_high"
    DERATED --> HP_ONLY: "ceiling_restored"
    HP_PTC_ASSIST --> SAFE_STATE: "overtemp OR overcurrent OR stuck_relay"
    PTC_ONLY --> SAFE_STATE: "coolant_flow_loss OR plausibility_fault"
    SAFE_STATE --> INIT: "ignition_cycle AND fault_cleared"
    SAFE_STATE --> OFF: "IG_OFF"
```

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-EN-CTH-PTC` — HVAC / Heat-Pump Mode, Refrigerant-Loop Coordination and PTC Staging

**Responsibility:** computes heat/cool demand, selects the HVAC/heat-pump mode, issues `hp_mode_req` and `comp_rpm_limit` to `ECU-EN-HEAT`, stages PTC/coolant-heater duty inside the `ptc_duty_ceiling` from `ECU-EN-TSUP`, and supervises mode acknowledgement. ASIL-B *(illustrative)*.

```mermaid
flowchart TD
    IN1["cabin_t_target and cabin_t from CEIL"] --> DEMAND["HeatCoolDemand"]
    IN2["ptc_duty_ceiling from TSUP"] --> CLAMP["CeilingClamp"]
    IN3["hp_mode_ack and refrig_p and evap_t from HEAT"] --> ACK["ModeAckSupervisor"]
    IN4["coolant_flow from COOLP"] --> FLOW["FlowGate"]
    DEMAND --> MODESEL["ModeSelector"]
    ACK --> MODESEL
    FLOW --> MODESEL
    MODESEL --> HPREQ["HpModeCommand"]
    MODESEL --> PTCSTAGE["PtcStageScheduler"]
    CLAMP --> PTCSTAGE
    PTCSTAGE --> OUT1["ptc_stage and ptc_duty to EFUSE"]
    HPREQ --> OUT2["hp_mode_req and comp_rpm_limit to HEAT"]
    MODESEL --> OUT3["cabin_thermal_state to HMI"]
    ACK -->|"ack_timeout_or_conflict"| ERR["Request safe state via SWC-EN-CTH-SAFE"]
```

```mermaid
flowchart TD
    A["ModeSelector entry"] --> B{"cool_demand"}
    B -->|"yes"| C["hp_mode = COOL; PTC off"]
    B -->|"no"| D{"heat_demand"}
    D -->|"no"| E["hp_mode = IDLE; PTC off"]
    D -->|"yes"| F{"hp_available AND ack_valid AND flow_ok"}
    F -->|"yes"| G["hp_mode = HEAT; comp_rpm_limit = requested"]
    G --> H{"heat_deficit > calibrated threshold"}
    H -->|"yes"| I["PTC assist = min deficit ceiling"]
    H -->|"no"| J["PTC assist = 0"]
    F -->|"no"| K["hp_mode = OFF; comp_rpm_limit = 0"]
    K --> L["PTC_ONLY duty = min demand ceiling"]
    C --> M["Apply rate limit and slew guard"]
    I --> M
    J --> M
    L --> M
    E --> M
    M --> N["Publish mode and PTC stage requests"]
```

```mermaid
sequenceDiagram
    participant CEIL as "SWC-EN-CTH-CEIL"
    participant PTC as "SWC-EN-CTH-PTC"
    participant TSUP as "ECU-EN-TSUP"
    participant HEAT as "ECU-EN-HEAT"
    participant SAFE as "SWC-EN-CTH-SAFE"
    participant EFUSE as "ECU-EN-EFUSE"
    CEIL->>PTC: "cabin_t_target cabin_t defrost_req"
    TSUP->>PTC: "ptc_duty_ceiling via E2E"
    PTC->>PTC: "select mode and clamp PTC stages"
    PTC->>HEAT: "hp_mode_req comp_rpm_limit"
    HEAT-->>PTC: "hp_mode_ack refrig_p"
    alt "ack valid"
        PTC->>EFUSE: "ptc_stage_enable ptc_duty"
    else "ack timeout or mismatch"
        PTC->>SAFE: "mode_conflict_flag"
        SAFE->>HEAT: "comp_rpm_limit = 0"
        SAFE->>EFUSE: "ptc_stage_enable = 0"
    end
```

| Aspect | Design |
|---|---|
| Inputs | `cabin_t_target`, `cabin_t`, `defrost_req` (CEIL); `ptc_duty_ceiling`, `loop_priority` (TSUP, E2E); `hp_mode_ack`, `comp_rpm_act`, `refrig_p`, `evap_t` (HEAT, E2E); `coolant_flow` (COOLP); `power_mode`, `shed_level` (PWR) |
| Outputs | `hp_mode_req`, `comp_rpm_limit` (HEAT); `ptc_stage`, `ptc_duty` (EFUSE / heater power stage); `cabin_thermal_state`, `cabin_derate_status` (HMI); `mode_conflict_flag` (SAFE) |
| Scheduling | Protection-relevant stage clamp in 10 ms *(illustrative)* OS task on ASIL-B partition; mode arbitration and ramp in 100 ms *(illustrative)* task; WCET <= 1 ms / <= 5 ms *(illustrative)* |
| Calibration | PTC stage duty breakpoints, heater ramp rate, `hp_mode_ack` supervision timeout *(illustrative)*, heat-deficit hysteresis, `shed_level` ceiling map per variant *(assumption)* |
| Failure modes / DTC | Mode ack timeout, conflicting refrigerant/PTC state, ceiling E2E loss, coolant-flow loss → `DTC-EN-CTH-01..04` *(illustrative)*; UDS `0x19`/`0x22` DID `F1A1` *(illustrative)* |

### 6.2 `SWC-EN-CTH-CEIL` — Cabin Comfort and Airflow Optimisation

**Responsibility:** acquires panel/HMI target temperature and cabin/ambient/humidity inputs, computes comfort error and airflow setpoints (blower RPM, flap position, recirculation), enforces defrost/demist override and feed-forward solar/ambient compensation, and passes `cabin_t_target`, `cabin_t` and `defrost_req` to `SWC-EN-CTH-PTC`. QM with ASIL-B interface to defrost path *(illustrative)*.

```mermaid
flowchart TD
    PANEL["HVAC panel target and blower request"] --> FILT["InputDebounceAndFilter"]
    CAB["Cabin temp and humidity sensors"] --> FILT
    AMB["Ambient and solar inputs"] --> FF["FeedForwardComp"]
    FILT --> ERR["ComfortError"]
    FF --> ERR
    DEF["Defrost or demist demand"] --> OVER["DefrostOverride"]
    ERR --> MAP["AirflowMap"]
    OVER --> MAP
    MAP --> BLOW["blower_rpm"]
    MAP --> FLAP["flap_pos and recirc_lock"]
    MAP --> DEMOUT["cabin_t_target cabin_t defrost_req"]
    BLOW --> LIN["LIN actuator outputs"]
    FLAP --> LIN
    FILT -->|"sensor_open_or_short"| SAFE["Request degraded ventilation via SAFE"]
```

```mermaid
flowchart TD
    S["Evaluate comfort error"] --> D{"defrost_req active"}
    D -->|"yes"| F["flap = WINDSHIELD; recirc = OFF"]
    D -->|"no"| R{"recirculation requested AND air_quality_ok"}
    R -->|"yes"| C["recirc = ON"]
    R -->|"no"| V["recirc = OFF; fresh air"]
    F --> B{"abs_error > comfort_deadband"}
    C --> B
    V --> B
    B -->|"yes"| H["blower_rpm = map error and target temp"]
    B -->|"no"| L["blower_rpm = minimum ventilation"]
    H --> G{"cold_heater_lockout OR cutout_active"}
    L --> G
    G -->|"yes"| Z["blower_rpm = 0 until heater case warm"]
    G -->|"no"| O["Publish blower and flap setpoints"]
    Z --> O
```

```mermaid
sequenceDiagram
    participant DRV as "Driver HVAC panel"
    participant CEIL as "SWC-EN-CTH-CEIL"
    participant SENS as "LIN cabin and humidity sensors"
    participant PTC as "SWC-EN-CTH-PTC"
    participant SAFE as "SWC-EN-CTH-SAFE"
    participant ACT as "LIN blower and flap actuators"
    DRV->>CEIL: "target_temp blower_req defrost_switch"
    SENS-->>CEIL: "cabin_t humidity"
    CEIL->>CEIL: "debounce filter and comfort error"
    CEIL->>PTC: "cabin_t_target cabin_t defrost_req"
    CEIL->>ACT: "blower_rpm flap_pos recirc"
    ACT-->>CEIL: "actuator_ack or LIN_timeout"
    alt "LIN timeout or sensor fault"
        CEIL->>SAFE: "comfort_io_fault"
        SAFE->>ACT: "safe ventilation and defrost default"
    end
```

| Aspect | Design |
|---|---|
| Inputs | HVAC panel target/blower/defrost, `cabin_t`, `humidity`, `ambient_t`, solar load *(assumption)*, LIN actuator acknowledgements |
| Outputs | `blower_rpm`, `flap_pos`, `recirc_lock` (LIN actuators); `cabin_t_target`, `cabin_t`, `defrost_req` (PTC SWC); `comfort_io_fault` (SAFE SWC) |
| Scheduling | 100 ms *(illustrative)* QM OS task on isolated OS-Application; no direct hardware PTC enable path |
| Calibration | Comfort deadband, blower map, defrost humidity/frost threshold, cold-heater blower lockout temperature *(illustrative)*, variant zone count for `VAR-PSUV-001` *(assumption)* |
| Failure modes / DTC | Cabin sensor open/short, LIN blower/flap timeout, actuator end-stop stall → `DTC-EN-CTH-05..07` *(illustrative)*; UDS `0x22` DID `F1A2` *(illustrative)* |

### 6.3 `SWC-EN-CTH-SAFE` — Sensor Plausibility, Compressor/PTC Protection and Safe State

**Responsibility:** performs independent plausibility and range checks on cabin/evaporator/coolant/PTC temperature and PTC current, verifies `ptc_i` against commanded `ptc_stage` (stuck-relay detection), checks refrigerant pressure and compressor acknowledgement consistency, drives the dual-inverted software enable and hardwired cut-out request, and enforces safe state within FTTI < 100 ms *(illustrative)*. ASIL-B *(illustrative)*.

```mermaid
stateDiagram-v2
    [*] --> NOMINAL
    state "NOMINAL: all plausibility checks pass" as NOMINAL
    state "SUSPECT: debounce counter running" as SUSPECT
    state "DERATE: duty ceiling reduced" as DERATE
    state "LATCH_OFF: PTC stages disabled cut-out asserted" as LATCH_OFF
    state "SAFE_STATE: PTC off compressor zero cut-out asserted" as SAFE_STATE
    state "RECOVERY_BLOCKED: ignition cycle required" as RECOVERY_BLOCKED
    NOMINAL --> SUSPECT: "single_channel_out_of_range OR current_mismatch"
    SUSPECT --> NOMINAL: "check_recovers_before_debounce"
    SUSPECT --> DERATE: "debounce_threshold_reached"
    DERATE --> NOMINAL: "temperature_and_current_recover"
    DERATE --> SAFE_STATE: "overtemp OR coolant_flow_loss OR stuck_relay"
    NOMINAL --> SAFE_STATE: "hardwired_cutout_feedback_mismatch"
    SAFE_STATE --> LATCH_OFF: "cutout_ack_verified"
    LATCH_OFF --> RECOVERY_BLOCKED: "Dem_event_latched"
    RECOVERY_BLOCKED --> NOMINAL: "ignition_cycle AND fault_cleared AND crc_ok"
```

```mermaid
sequenceDiagram
    participant ADC as "ADC and IoHwAb"
    participant SAFE as "SWC-EN-CTH-SAFE"
    participant PTC as "SWC-EN-CTH-PTC"
    participant EFUSE as "ECU-EN-EFUSE"
    participant HW as "Hardwired PTC cutout"
    participant DEM as "Dem and Dcm"
    ADC->>SAFE: "ptc_i case_t evap_t coolant_t"
    EFUSE->>SAFE: "overcurrent_flag ch_state"
    SAFE->>SAFE: "range rate and stage-current plausibility"
    alt "stuck relay or overtemp or overcurrent"
        SAFE->>PTC: "safe_state_request = TRUE"
        SAFE->>HW: "cutout_assert = TRUE"
        HW-->>SAFE: "cutout_feedback = OPEN"
        SAFE->>EFUSE: "ptc_stage_enable = 0 via dual-inverted enable"
        SAFE->>DEM: "Dem_SetEventStatus FAILED + freeze frame"
    else "nominal"
        SAFE->>PTC: "safety_ceiling = min(TSUP_ceiling thermal_ceiling)"
    end
    DEM-->>DEM: "UDS 0x19 and 0x22 readout on request"
```

| Aspect | Design |
|---|---|
| Inputs | Raw ADC `ptc_i`, `case_t`, `evap_t`, `coolant_t`, `coolant_flow`; `ptc_stage` command feedback; `overcurrent_flag` from `ECU-EN-EFUSE`; cut-out feedback; `ptc_duty_ceiling` from TSUP |
| Outputs | `safety_ceiling`, `safe_state_request`, `cutout_assert`, dual-inverted `ptc_enable_a` / `ptc_enable_b`, `comp_rpm_limit = 0` override, Dem event status |
| Scheduling | 10 ms *(illustrative)* ASIL-B OS task, highest priority in `ZCU-FL` safety partition; bounded loops and static storage |
| Calibration | Temperature range/rate-of-change limits, current-vs-stage tolerance band, debounce counts, coolant-flow minimum *(illustrative)*, recovery key-cycle policy *(assumption)* |
| Failure modes / DTC | PTC overtemperature, PTC overcurrent, stuck relay / welded contactor, sensor open/short/plausibility, refrigerant pressure fault, coolant-flow loss → `DTC-EN-CTH-01..04` *(illustrative)* and `DTC-EN-HEAT-01..04` peer events |

### 6.4 `SWC-EN-CTH-DIAG` — Diagnostics, UDS, Configuration and Security

**Responsibility:** owns AUTOSAR Dem/FiM event coordination, Dcm UDS service handling (`0x19`, `0x22`, `0x29`, `0x31`, `0x2E`), freeze-frame provisioning, variant coding and calibration CRC checks, security-event logging and A/B OTA rollback confirmation. QM / SEC with ASIL-B diagnostic interlock *(illustrative)*.

```mermaid
flowchart TD
    TST["Tester over DoCAN or DoIP gateway"] --> DCM["Dcm UDS dispatcher"]
    DCM --> AUTH{"0x29 Authentication passed"}
    AUTH -->|"no"| NRC["NRC 0x33 securityAccessDenied and security log"]
    AUTH -->|"yes"| SVC{"Service ID"}
    SVC -->|"0x19"| DEM["Dem event status and freeze frame"]
    SVC -->|"0x22"| DID["Read DID: cabin_t ptc_i hp_mode variant_code"]
    SVC -->|"0x2E"| WR["Write variant coding with CRC check"]
    SVC -->|"0x31"| RID["RoutineControl bounded actuator test"]
    RID --> INT{"SWC-EN-CTH-SAFE interlocks OK"}
    INT -->|"no"| REJ["Reject routine and latch diagnostic event"]
    INT -->|"yes"| RUN["Execute bounded test and restore safe state"]
    WR --> CRC["Recompute config CRC and monotonic version"]
    CRC -->|"invalid"| SAFE["Force PTC safe ceiling and config DTC"]
    DEM --> LOG["Diagnostic event memory and NvM"]
```

```mermaid
stateDiagram-v2
    [*] --> DEF_SESS
    state "DEFAULT: no actuator routines" as DEF_SESS
    state "EXTENDED: DID and DTC reads" as EXTENDED
    state "AUTHENTICATED: 0x29 passed" as AUTHENTICATED
    state "ROUTINE_ACTIVE: bounded 0x31 test" as ROUTINE_ACTIVE
    state "SECURITY_LOCK: failed auth limit" as SECURITY_LOCK
    DEF_SESS --> EXTENDED: "0x10 DiagnosticSessionControl"
    EXTENDED --> AUTHENTICATED: "0x29 Authentication OK"
    AUTHENTICATED --> SECURITY_LOCK: "auth_failures >= limit"
    AUTHENTICATED --> ROUTINE_ACTIVE: "0x31 start AND SAFE_interlocks_OK"
    ROUTINE_ACTIVE --> AUTHENTICATED: "routine_complete AND safe_state_restored"
    ROUTINE_ACTIVE --> DEF_SESS: "safety_fault OR session_timeout"
    SECURITY_LOCK --> DEF_SESS: "power_cycle OR lock_timer_expiry"
    EXTENDED --> DEF_SESS: "S3Server timeout"
```

| Aspect | Design |
|---|---|
| Inputs | UDS requests from Dcm, Dem event status, freeze-frame data from SAFE/PTC/CEIL, NvM config items, HSM authentication result |
| Outputs | UDS responses/NRCs, Dem_SetEventStatus calls, safe-ceiling request on invalid config, security-event log |
| Scheduling | Event-driven on diagnostic OS task *(illustrative)*; routine actuation gated by 10 ms safety supervision |
| Calibration | DID/RID numeric mapping, auth rate-limit window, freeze-frame DID set, config CRC polynomial/version *(illustrative)* |
| Failure modes / DTC | Config CRC fault, diagnostic bypass attempt, NvM write failure, authentication failure → `DTC-EN-CTH-08..10` *(illustrative)*; UDS `0x19`, `0x22`, `0x29`, `0x31`, `0x2E` |

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values, thresholds and FTTI allocations below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-CTH-01` | PTC overtemperature / case temp above cut-off *(illustrative)* | `SWC-EN-CTH-SAFE` | PTC stages off, cut-out asserted, compressor limit 0 | `0x19` + freeze frame `F1A1` | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-02` | PTC overcurrent or eFuse channel trip | `SWC-EN-CTH-SAFE` / `ECU-EN-EFUSE` | Latch-off stage, cut-out asserted | `0x19`, `0x22` DID `F1A1` | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-03` | Stuck relay / commanded-off current still present | `SWC-EN-CTH-SAFE` | Hardwired cut-out, recovery blocked until key cycle | `0x19` + extended data | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-04` | Sensor plausibility / open / short / coolant-flow loss | `SWC-EN-CTH-SAFE` | Derate then PTC off; heat-pump request zeroed | `0x19`, `0x22` DID `F1A2` | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-05` | LIN blower / flap timeout or stall | `SWC-EN-CTH-CEIL` | Fallback ventilation / defrost flap default | `0x19`, `0x31` actuator test | QM |
| `DTC-EN-CTH-06` | `ptc_duty_ceiling` E2E CRC or counter error | `SWC-EN-CTH-PTC` | Use locally stored safe ceiling *(assumption)* | `0x19`, `0x22` DID `F1A3` | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-07` | `hp_mode_ack` timeout or refrigerant pressure conflict | `SWC-EN-CTH-PTC` / `SWC-EN-CTH-SAFE` | Compressor limit 0, PTC-only or safe state | `0x19`, `0x22` DID `F1A4` | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-08` | Variant coding / calibration CRC invalid or downgraded | `SWC-EN-CTH-DIAG` | PTC disabled, safe cooling ceiling | `0x19`, `0x2E`, `0x22` | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-09` | Diagnostic authentication failure / routine bypass attempt | `SWC-EN-CTH-DIAG` | NRC `0x33`, security-event log, lock timer | `0x29`, `0x19` | SEC |
| `DTC-EN-CTH-10` | Hardware cut-out feedback mismatch | `SWC-EN-CTH-SAFE` | Safe state and Dem freeze frame | `0x19` | ASIL-B *(illustrative)* |

**Open calibration items:** (1) OEM HARA to confirm ASIL-B *(illustrative)* and FTTI < 100 ms *(illustrative)* for heater stuck-on; (2) actual PTC power stages, stage count, HV vs LV heater topology and `ECU-EN-EFUSE` channel allocation *(assumption)*; (3) ISO 16750-4 climatic code for HVAC-plenum mounting *(assumption)*; (4) `ECU-EN-TSUP` priority order and 65 °C coolant derate point, flagged as *G-D6-07* in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md); (5) E2E profile, DataIDs and SecOC freshness values for `ZCU-FL` CAN FD frames *(illustrative)*; (6) numeric DTC/DID/RID allocation.

---

## Reality Cross-Check

1. **Role boundary versus production integrated thermal management.** The D6 web evidence documents production integrated thermal management coupling a refrigerant loop (electric compressor, expansion valves, chiller, water-cooled condenser) with coolant loops through multi-port valves, with published prototype figures of ≈11 kW cooling / ≈16 kW heating for an R290 heat-pump module and 2.5 L/min as a balanced battery-loop operating point ([D6 web evidence](../web-evidence/06-energy-charging-thermal.md), accessed 2026-12-26). This supports splitting refrigerant compressor ownership into `ECU-EN-HEAT` (`ZCU-FR`) and cabin PTC/airflow ownership into `ECU-EN-CTHERM` (`ZCU-FL`), as done here, but the title "Heat-Pump Control ECU" is broader than the 01c catalogue row "Cabin Thermal / PTC Heater ECU". Auditors must not credit `ECU-EN-CTHERM` with the compressor inverter safety case; it only issues mode/RPM-limit requests.
2. **Scope of ISO 26262.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) explicitly excludes hazards of electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion and release of energy **unless directly caused by malfunctioning E/E behaviour**. A PTC heater fire caused by an E/E stuck-driver fault is therefore in scope as an E/E malfunction safety goal, whereas passive material flammability or coolant chemistry hazards belong to other standards. This dossier states the safety goal in E/E malfunction terms and leaves thermal-runaway chemistry to `ECU-EN-BTHERM` / `ECU-PT-BMS`.
3. **ASIL-B allocation and hardware cut-out.** The ASIL-B / FTTI < 100 ms values are *(illustrative)* and not derived from a completed OEM HARA. A calibrated heater can create a hazard faster than a 100 ms software loop; hence the dossier places a < 20 ms *(illustrative)* independent hardware cut-out at the G2 zone boundary and uses dual-inverted software enable storage, consistent with hardware safety-measure practice in [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) (accessed 2026-12-26). This split must be verified with the actual PTC time constant during `HWE`/`SYS.2`.
4. **E2E limits.** [AUTOSAR CP SWS E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26) states that E2E profiles do **not** guarantee data actuality and that the library cannot call Dem/DET; the caller SWC must perform error handling and reporting. Accordingly `SWC-EN-CTH-PTC` and `SWC-EN-CTH-SAFE` implement timeout supervision and Dem reporting rather than relying on E2E CRC alone.
5. **Priority and derate calibration gap.** *G-D6-07* in the D6 web evidence flags that the priority order battery > HV electronics > cabin > solar and 65 °C coolant derate *(assumption)* / *(illustrative)* are mode-, refrigerant- and cell-chemistry-dependent; in cold soak, battery heating may outrank cabin heating. `ECU-EN-CTHERM` therefore treats the ceiling from `ECU-EN-TSUP` as an authoritative input with a locally stored conservative fallback rather than hard-coding a priority order, and requires local actuator fallback when SOME/IP arbitration is unavailable.
6. **EMC and environmental qualification.** [UN R10](https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf) (accessed 2026-12-26) 06 series Supplement 3 specifies charging-harness layout for EMC testing, and [UN R10 07 series Amend 4](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) (accessed 2026-12-26) incorporates the 07 series into the consolidated text; [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) and [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) (accessed 2026-12-26) define electrical loads and climatic codes respectively. PTC PWM switching is a credible conducted-emission source, so UN R10 qualification must include heater-active modes, not only standby.

---
`ECU-EN-CTHERM` thermal arbitration and preconditioning logic respond to `G4-005`, `G4-006`, `G4-022`, `G2-013` and `G4-027` on model fidelity, derating and coupled thermal control.

## References

- ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Product development at the system level (TSR and technical safety concept): https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Product development at the hardware level (hardware safety mechanisms): https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO 26262-6:2018 — Product development at the software level (SSR, software architectural design, unit verification): https://www.iso.org/standard/68388.html (accessed 2026-12-26)
- ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (criteria for coexistence of elements): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of Diagnostic Event Manager (Dem): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of RTE Software: https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf (accessed 2026-12-26)
- AUTOSAR CP R26-11 — Overview of Functional Safety Measures in AUTOSAR: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf (accessed 2026-12-26)
- ISO 16750-2:2023 — Road vehicles — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- ISO 16750-4:2023 — Road vehicles — Environmental conditions and testing — Part 4: Climatic loads: https://www.iso.org/standard/77580.html (accessed 2026-12-26)
- UN Regulation No. 10 — 06 series Amendment 3 (electromagnetic compatibility, charging-harness test layout): https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf (accessed 2026-12-26)
- UN Regulation No. 10 — 07 series Amendment 4 consolidated text: https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
- ISO 14229-1:2026 — Road vehicles — Unified diagnostic services (UDS) — Part 1: Application layer: https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)

