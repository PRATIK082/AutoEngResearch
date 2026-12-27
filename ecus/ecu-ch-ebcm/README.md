# ECU-CH-EBCM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ebcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ebcm.md).

# ECU-CH-EBCM — Brake Control Module / EBCM (ABS+ESC Merge): Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-CH-EBCM` · **Canonical name:** Brake Control Module / EBCM (ABS+ESC merge) · **Domain:** `D2 — Chassis, Braking & Dynamics` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `WEB-A4` — `SAFETY-ISLAND` / `AURIX TC4x` / `CAN FD` / `ASIL-D` / `EDGE`
**Parent derivation:** [02-chassis-braking-dynamics.md](../domains/02-chassis-braking-dynamics.md) · [web-evidence/02-chassis-braking-dynamics.md](../web-evidence/02-chassis-braking-dynamics.md) · [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)
**Diagram standard:** [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`, quoted ASCII labels)
**Evidence access:** 2026-12-26 · **Gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA, ETBS reserve sizing and HIL/track sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-CH-EBCM` is the production-packaged ASIL-D electronic brake control module that merges `ECU-CH-ABS` (anti-lock slip regulation), `ECU-CH-ESC` (yaw/lateral stability), `ECU-CH-TCS` (drive-wheel traction control) and `ECU-CH-HSA` (hill start assist) onto one hydraulic modulator ECU. It acquires four wheel-speed pulses, direct yaw-rate/lateral/longitudinal acceleration, steering angle and dual `ECU-CH-PED` brake-demand channels; drives 4 inlet plus 4 outlet solenoid valves, a return pump and isolation/traction valves; and coordinates regen-to-friction blending, ADAS AEB/MRM requests and ETBS energy management. UN R13-H 02 series (EU 2026/502) adds a dedicated Electrical Transmission Braking System chapter for systems whose service braking relies exclusively on electrical energy storage: eight full brake pedal applications followed by secondary braking on the ninth, an Energy Management System, red warning when two independent circuits no longer ensure secondary performance, acoustic signal no later than 60 s after red warning, and a Low Energy Emergency Function reducing speed to at most 20 km/h within 60 s after the acoustic signal, with Annex 8 requiring FMEA/FTA, safety strategy, fallback description and verification plans ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26). ESC behaviour follows UN R13-H §2.25 and Annex 9 Part A ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), accessed 2026-12-26) and FMVSS 126 S5.1.1–S5.1.3 ([eCFR 49 CFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26); ABS follows UN R13-H Annex 6 (full cycling, adhesion utilisation epsilon >= 0.75, >= 80 percent Type-0 performance 5.15 m/s² under single electrical failure, sensor anomaly detection by 10 km/h or 15 km/h when wheel non-rotation delays verification).

**Working concept in one paragraph.** After HSM secure boot and signed variant binding, `SWC-CH-EBCM-SAFETY` confirms dual-rail supply, valve current feedback and brake energy reserve. `SWC-CH-EBCM-ABS` computes wheel slip, reference speed and ABS phase modulation with ABS wheel-slip ceiling priority; `SWC-CH-EBCM-ESC` computes desired yaw, side-slip derivative, TCS/HSA interventions and ADAS AEB/MRM pressure gating; `SWC-CH-EBCM-HYD` allocates valve/pump phases, regen-to-friction blend and ETBS energy management. Every command passes an independent dual-inverted safety gate in `SAFETY` before PWM drive. On fault the module degrades modulation, drives the yellow ABS/ESC tell-tale and preserves conventional hydraulic or independent backup braking; on ETBS reserve exhaustion it escalates through the red/acoustic warning and low-energy emergency deceleration ladder.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([D2 domain §1.2](../domains/02-chassis-braking-dynamics.md)) | Assessment for `ECU-CH-EBCM` | Placement consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI under 20 ms *(illustrative)*, fail-safe actuator loop | **PASS — binding.** ABS/ESC modulation and ETBS emergency function must not depend on ZCU scheduling | Retain dedicated `SAFETY-ISLAND` with lockstep core pair, critical rail and local solenoid/pump drivers |
| `G2` | Regional high-count I/O, local power switching | Local to modulator board, not zonal | Valve/pump power stages stay on EBCM PCB; no ZCU in the modulation loop |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Delegated | `ECU-CH-VDC` / `ECU-CH-CA` advise; EBCM retains final pressure-authority gate |
| `G4` | Safety redundancy / variant portability | **PASS — conditional on real channel independence (G2).** Independent booster, ESC, redundant brake unit or hydraulic fallback must be physically evidenced | Verify independent supply, clock, bus and actuator path plus ISO 26262-9 Clause 7 DFA before any `B(D)+B(D)` claim |
| `G5` | Certified legacy ABS/ESC algorithm reuse | **PASS — primary rationale.** Production consolidates certified ABS/TCS/ESC/HSA algorithms into one EBCM | Functional IDs `ABS`, `ESC`, `TCS`, `HSA`, `VDC` keep their safety goals, DTC ownership and `Implements` traces |

```mermaid
flowchart TD
  START["Candidate function EBCM merge"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH EBCM"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS advisory only"]
  ISLAND --> G4{"G4 real independent backup channel"}
  G4 -->|"YES"| IND["Bind independent supply clock bus and actuator path"]
  G4 -->|"NO"| NODEC["No decomposition credit one channel only"]
  IND --> G5{"G5 certified ABS ESC TCS HSA reuse"}
  NODEC --> G5
  G5 -->|"YES"| MERGE["Merge functional IDs keeping safety and DTC ownership"]
  G5 -->|"NO"| KEEP["Keep discrete functional allocation"]
```

### 1.2 Host, SoC class, stack, envelopes and variants

| Attribute | Value | Basis |
|---|---|---|
| Host | `SAFETY-ISLAND` — dedicated hydraulic modulator-mounted ECU in engine bay / underbody splash-protected zone | Master catalogue §3 `WEB-A4`; D2 `G1`, `G5` |
| SoC class | `AURIX TC4x`-class 32-bit multicore lockstep safety MCU with HSM, hardware safety monitor, eFuse/ADC/time-triggered PWM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R26-11/R24-11: OSEK/AUTOSAR OS, CAN FD COM, E2E Profile 5 (wheel-speed/pedal/status) and Profile 4 (IMU/ADAS high-integrity PDUs), SecOC, Dem/Dcm/FiM/NvM/WdgM, Csm/HSM secure boot, UDS/DoIP diagnostics | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D Safety Goals `SG-CH-EBCM-001` (prevent loss of service braking including ETBS reserve exhaustion) and `SG-CH-EBCM-002` (prevent unintended yaw torque), plus inherited `SG-CH-01/02` from `ECU-CH-ESC` *(OEM HARA pending)*; ASIL-D reference PMHF under 10 FIT (10^-8/h), SPFM >= 99 percent, LFM >= 90 percent; public braking-loss analysis target 10 FIT | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [TI FIT/FMEDA summary](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), [GM braking-loss analysis report](https://thebrakereport.com/gm-engineers-develop-analysis-tool-for-brake-by-wire-systems), accessed 2026-12-26 |
| FTTI / cycle | Safety FTTI 10–20 ms *(illustrative)*; 2–5 ms pressure modulation, <= 10 ms slip/yaw estimation, 20 ms ETBS energy-management task *(illustrative)*; ISO 26262-4 6.4.2 NOTE 3 explicitly uses a brake-by-wire power-supply safety mechanism for specifying emergency operation tolerance time interval when safe state is unreachable within FTTI | `REQ-CH-PERF-003`; [ISO 26262-4:2018](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26; D2 G11 |
| Power / ETBS reserve | 12 V nominal LV, 9–16 V full performance *(assumption)*, 6 V cold-crank dip *(illustrative)*; ETBS electrical storage sized for **8 full brake pedal applications** and secondary braking on the **9th** (sourced UN R13-H 02 series), monitored by EMS; `PWR-LV-CRITICAL` independent feed; pump motor peak 20–30 A for <= 3 s *(illustrative)* | [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26; `REQ-CH-ENV-002/003` |
| Thermal / EMC | -40 to +125 C junction grade *(assumption)*; -40 to +85 C ambient with pump duty derate above 105 C board temperature *(illustrative)*; UN R10 EMC compliance required by UN R13-H Annex 6 §4.3; thermal shutdown never disables passive hydraulic fallback | `REQ-CH-ENV-001`, `REQ-CH-ENV-004` |
| Compute / memory | 25–35 percent CPU at 5 ms *(illustrative)*; 2–4 MB Flash, 256–512 KB RAM, 64 KB NvM calibration + DTC freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001`: regen-to-friction blend 0.2–0.3 g with `ECU-PT-BMS`/`VCU`/`MCU`, dual `ECU-CH-PED` demand, BBW primary/redundant coordination; `VAR-PSUV-001`: direct ASIL-D ADAS AEB/MRM stability gate and SOTIF cancellation; `VAR-CVAN-001`: UN R13 Annex 13 ABS categories and Annex 21 directional/roll-over stability, two independent circuits each acting on at least two wheels | D2 §6 note; [Bosch ESP hev module](https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module), [GRVA-16-07e](https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf), accessed 2026-12-26 |

```mermaid
flowchart LR
  subgraph SENS["Sensors and demand"]
    WSS["4 wheel speed sensors"]
    IMU["Yaw rate and accel IMU"]
    SAS["Steering wheel angle"]
    PED["ECU CH PED dual demand"]
    CA["ECU CH CA AEB and MRM"]
    VCU["ECU PT VCU regen blend"]
  end
  subgraph EBCM["ECU CH EBCM SAFETY ISLAND"]
    SAF["SWC CH EBCM SAFETY"]
    ABS["SWC CH EBCM ABS"]
    ESC["SWC CH EBCM ESC"]
    HYD["SWC CH EBCM HYD"]
  end
  subgraph MOD["Hydraulic modulator and ETBS"]
    VALVES["4 inlet and 4 outlet solenoids"]
    PUMP["Return pump and isolation valves"]
    PRS["Master and wheel circuit pressure sensors"]
    STOR["ETBS electrical energy reserve"]
  end
  WSS -->|"1 ms pulse integration"| ABS
  IMU -->|"CAN FD E2E P04"| ESC
  SAS -->|"CAN FD E2E P05"| ESC
  PED -->|"Dual demand E2E P05"| ABS
  CA -->|"SecOC P04 periodic"| ESC
  VCU -->|"Regen availability E2E P05"| HYD
  ABS -->|"Slip and ABS ceiling"| HYD
  ESC -->|"Yaw TCS HSA requests"| HYD
  HYD -->|"Raw valve and pump request"| SAF
  SAF -->|"Dual inverted guarded enable"| VALVES
  SAF -->|"Dual inverted guarded enable"| PUMP
  PRS -->|"Pressure feedback"| ABS
  PRS -->|"Pressure feedback"| HYD
  STOR -->|"EMS reserve state"| HYD
  SAF -->|"Warning lamp and DTC"| SENS
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-EBCM-001` | Service braking with ABS full cycling | Driver | IG_ON, `ARMED`, brake demand > 0, wheel slip above ABS limit | Dual pedal demand -> repeated inlet hold / outlet dump / inlet build -> epsilon >= 0.75 and Type-0 6.43 m/s² | ASIL-D | `UC-CH-001`, `REQ-CH-FUN-001`, `ECU-CH-EBCM`, `ECU-CH-ABS` |
| `UC-EBCM-002` | ESC yaw stabilisation concurrent with ABS/TCS | Driver + road | Speed >= 20 km/h, yaw-rate residual above threshold, split-mu | Direct yaw rate + side-slip derivative -> individual wheel differential brake; ESC activatable while ABS/TCS active (FMVSS 126 S5.1.3) | ASIL-D | `UC-CH-002`, `REQ-CH-FUN-002`, `ECU-CH-EBCM`, `ECU-CH-ESC` |
| `UC-EBCM-003` | TCS drive-slip and HSA hill-hold merge | Driver + grade | Drive-wheel slip above target or standstill on grade | Torque-truncation request + inner-rear brake or grade-hold pressure until launch hysteresis satisfied *(illustrative)* | ASIL-D | `UC-CH-003`, `REQ-CH-FUN-002`, `ECU-CH-EBCM`, `ECU-CH-TCS`, `ECU-CH-HSA` |
| `UC-EBCM-004` | Regen-to-friction blend with ABS cut-out | Driver + BEV | `VAR-CEV-001`, decel demand 0.2–0.3 g, ABS inactive | EMS/VDC regen allocation -> hydraulic friction make-up -> immediate ABS cut-out of regen on wheel slip | ASIL-D | `UC-CH-001`, `REQ-CH-VAR-001`, `ECU-CH-EBCM`, `ECU-PT-VCU` |
| `UC-EBCM-005` | ADAS AEB / MRM pressure request gating | `ECU-CH-CA` / ADS | ODD valid, SecOC/P04 valid, periodic heartbeat | Safety gate plausibility and authority -> pressure command; SOTIF confidence loss cancels ADAS request but preserves driver braking | ASIL-D + ISO 21448:2022 | `UC-CH-005`, `REQ-CH-FUN-004`, `ECU-CH-EBCM`, `ECU-CH-CA` |
| `UC-EBCM-006` | ETBS reserve depletion and low-energy emergency function | Driver / ADS | 8 full applications consumed, electrical storage below secondary threshold | EMS -> red warning -> acoustic signal <= 60 s -> low-energy emergency function decelerating to <= 20 km/h within 60 s after acoustic | ASIL-D | `UC-CH-012`, `REQ-CH-SAF-001`, `ECU-CH-EBCM`, `ECU-CH-BBW-RED` |
| `UC-EBCM-007` | Single electrical fault degradation and workshop diagnostics | Driver / workshop | Wheel-speed open, IMU fault, pump/valve electrical fault, E2E loss or `0x31` routine | Yellow ABS/ESC tell-tale, retain >= 5.15 m/s² single-failure Type-0 performance, freeze frame, `0x19`/`0x22`/`0x31` diagnostics | ASIL-D | `UC-CH-012`, `REQ-CH-DIA-001..003`, `ECU-CH-EBCM` |

```mermaid
stateDiagram-v2
  [*] --> BOOT
  BOOT --> INIT_PLAUS : hsm_boot_ok_and_signed_variant
  BOOT --> HYD_FALLBACK : boot_or_calibration_fault
  INIT_PLAUS --> ARMED : sensors_valves_and_reserve_ok
  INIT_PLAUS --> HYD_FALLBACK : initialisation_fault
  ARMED --> ABS_CYCLING : wheel_slip_above_abs_limit
  ARMED --> ESC_ACTIVE : yaw_error_above_threshold_and_speed_above_20
  ARMED --> HSA_HOLD : grade_standstill_hold
  ABS_CYCLING --> ARMED : slip_cleared
  ESC_ACTIVE --> ARMED : yaw_converged
  ESC_ACTIVE --> ABS_CYCLING : abs_ceiling_takes_priority
  HSA_HOLD --> ARMED : launch_release_confirmed
  ARMED --> ETBS_WARN : reserve_below_secondary_threshold
  ABS_CYCLING --> ETBS_WARN : reserve_below_secondary_threshold
  ESC_ACTIVE --> ETBS_WARN : reserve_below_secondary_threshold
  ETBS_WARN --> ETBS_EMERGENCY : acoustic_signal_and_60s_window
  ETBS_EMERGENCY --> HYD_FALLBACK : speed_below_20_kmh_or_safe_stop
  ABS_CYCLING --> DEGRADED_MOD : single_electrical_fault
  ESC_ACTIVE --> DEGRADED_MOD : sensor_or_valve_fault
  DEGRADED_MOD --> ARMED : authenticated_repair_and_self_test_pass
  HYD_FALLBACK --> ARMED : authenticated_repair_and_self_test_pass
```

---

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows follow the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-FUN-001` | SYS.1 / SWE.1 | Convert dual pedal demand into graduated service braking and execute repeated ABS full cycling on all four wheels | UN R13-H Annex 6 full cycling definition | ASIL-D / P0 | `REQ-CH-FUN-001`, `UC-CH-001` | `ATP-EBCM-001` track Type-0; `STP-EBCM-001` HIL low-mu | `UC-EBCM-001` |
| `REQ-EBCM-FUN-002` | SYS.1 / SWE.1 | Compute desired yaw from steering, speed and adhesion with direct yaw rate and estimated side-slip derivative; apply individual four-wheel pressure commands concurrent with ABS/TCS | UN R13-H §2.25, Annex 9 Part A 2.1/2.3; FMVSS 126 S5.1.1/S5.1.3 | ASIL-D / P0 | `REQ-CH-FUN-002`, `REQ-CH-FUN-003` | `ATP-EBCM-002` Sine with Dwell; `ITP-EBCM-001` | `UC-EBCM-002` |
| `REQ-EBCM-FUN-003` | SWE.1 / SWE.3 | Merge TCS torque truncation and HSA grade hold into the same valve/pump allocation without violating the ABS wheel-slip ceiling | D2 §6 `ECU-CH-EBCM` merge note | ASIL-D / P0 | `REQ-CH-FUN-003`, `UC-CH-003` | `ITP-EBCM-002` merged-function bench | `UC-EBCM-003` |
| `REQ-EBCM-FUN-004` | SWE.1 | Gate `CA_AEB_DecelReq` and `CA_MRM_SteerReq` on E2E + SecOC, ODD validity and SOTIF confidence; cancel ADAS authority on confidence loss without cancelling driver braking | ISO 21448:2022; `REQ-CH-SAF-004` | ASIL-D / P0 | `REQ-CH-FUN-004`, `REQ-CH-VAR-002` | `STP-EBCM-004` SOTIF trigger injection | `UC-EBCM-005` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-PERF-001` | SYS.1 | Achieve Type-0 mean fully developed deceleration >= 6.43 m/s² and worst-axle brake force within <= 0.6 s | UN R13-H §2.1.1 and §3.1.1 sourced limits | ASIL-D / P0 | `REQ-CH-PERF-001` | `ATP-EBCM-001` vehicle track | `UC-EBCM-001` |
| `REQ-EBCM-PERF-002` | SYS.2 / SWE.2 | Run pressure modulation at 2–5 ms and slip/yaw estimation <= 10 ms *(illustrative)* with bounded jitter and no overrun | 10–20 ms illustrative FTTI budget; web-evidence G11 per-goal derivation | ASIL-D / P0 | `REQ-CH-PERF-003` | `ITP-EBCM-003` OS timing trace | `UC-EBCM-001`, `UC-EBCM-002` |
| `REQ-EBCM-PERF-003` | SYS.1 / SWE.3 | Detect and react to safety-relevant sensor/actuator faults within 10–20 ms FTTI *(illustrative)* before unsafe pressure persists | `SG-CH-EBCM-001/002` FTTI budget *(assumption)* | ASIL-D / P0 | `REQ-CH-SAF-001` | `STP-EBCM-002` HIL fault injection | `UC-EBCM-007` |
| `REQ-EBCM-PERF-004` | SYS.1 | Retain >= 5.15 m/s² Type-0 capability under a single electrical failure affecting ABS only | UN R13-H Annex 6 §4.2 (80 percent of prescribed performance) | ASIL-D / P0 | `REQ-CH-SAF-001` | `ATP-EBCM-003` single-failure braking run | `UC-EBCM-007` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-SAF-001` | SYS.1 | `SG-CH-EBCM-001`: prevent loss of service braking including ETBS reserve exhaustion; `SG-CH-EBCM-002`: prevent unintended yaw torque; safe state = fail-silent primary modulation with passive hydraulic or independent backup braking, yellow/red/acoustic escalation | UN R13-H 02 ETBS Annex 4 Part B and Annex 8; HARA *(assumption)* | ASIL-D / P0 | `REQ-CH-SAF-001`, `HAZ-CH-EBCM-001` | `ATP-EBCM-001`, `ATP-EBCM-004`, `STP-EBCM-002` | `UC-EBCM-006`, `UC-EBCM-007` |
| `REQ-EBCM-SAF-002` | SYS.2 / HWE | Achieve ASIL-D hardware targets PMHF under 10 FIT, SPFM >= 99 percent, LFM >= 90 percent through lockstep core, dual rail, valve current sense and independent watchdog; any decomposition requires verified independence and DFA | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-9:2018 Table 1 and Clause 7](https://www.iso.org/standard/68391.html), accessed 2026-12-26; D2 G2 | ASIL-D / P0 | `REQ-CH-SAF-002`, `REQ-CH-PERF-005` | `STP-EBCM-005` FMEDA and dependent-failure analysis | `UC-EBCM-006`, `UC-EBCM-007` |
| `REQ-EBCM-SAF-003` | SWE.1 / SWE.3 | Dual-inverted valve/pump enable words, independent monitor-core check of pressure request vs pedal/yaw plausibility, E2E CRC/counter check before solenoid energisation | ISO 26262-6/9 FFI and defensive patterns | ASIL-D / P0 | `REQ-CH-SAF-001`, `MOD-CH-001` | `UTP-EBCM-SAF-001`, `ITP-EBCM-003` | `UC-EBCM-005`, `UC-EBCM-007` |
| `REQ-EBCM-SAF-004` | SYS.2 | Implement ETBS Energy Management System with reserve state, at least two independent circuits each acting on at least two wheels (heavy-vehicle principle), 8 full applications + 9th secondary, red warning, acoustic <= 60 s and low-energy emergency deceleration to <= 20 km/h within 60 s after acoustic | [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), [GRVA-16-07e](https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-001`, UN R13-H 02 Annex 8 | `ATP-EBCM-004` ETBS reserve and warning-ladder rig | `UC-EBCM-006` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signature-verified A/B images, rollback protection and signed ABS/ESC/ETBS calibration before enabling modulation | UN R155 / [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-EBCM-006` signed/unsigned image test | `UC-EBCM-007` |
| `REQ-EBCM-SEC-002` | SYS.2 / SWE.2 | Protect `CA_AEB_DecelReq`, `CA_MRM_SteerReq` and ADAS stability PDUs with SecOC MAC + freshness; protect chassis PDUs with AUTOSAR E2E P04/P05 | `REQ-CH-SEC-002`; spoofing/replay TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-EBCM-004` replay and MAC mismatch | `UC-EBCM-005` |
| `REQ-EBCM-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` calibration writes, `0x31` actuator self-tests and ETBS parameter changes unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is stationary with pedal released *(assumption)* | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); `REQ-CH-SEC-004` | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-EBCM-005` negative-response test | `UC-EBCM-007` |
| `REQ-EBCM-SEC-004` | SYS.2 | Block OTA activation while `ABS_CYCLING`, `ESC_ACTIVE`, `HSA_HOLD` or `ETBS_WARN` is set; report RXSWIN to `ECU-SY-VHM` / `ECU-SY-UCM` | UN R156 01 series (in force 2026-06-04) | ASIL-D / SEC-P1 | `REQ-CH-SEC-003`, `REQ-CH-DIA-005` | `ATP-EBCM-005` OTA inhibition test | `UC-EBCM-007` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001`; UN R13-H Annex 8 verification plans | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-EBCM-005` UDS conformance | `UC-EBCM-007` |
| `REQ-EBCM-DIA-002` | SWE.1 | Store DTC plus freeze frame for wheel-speed plausibility, yaw/IMU implausibility, pressure-sensor divergence, pump/valve electrical faults, E2E/SecOC loss, lost communication and ETBS reserve/EMS faults; drive yellow ABS/ESC and red ETBS warnings | UN R13-H Annex 6 §4.1, 02 series ETBS warning ladder; `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-EBCM-002`, `ATP-EBCM-004` | `UC-EBCM-006`, `UC-EBCM-007` |
| `REQ-EBCM-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for inlet/outlet valve self-test, pump prime, pressure-sensor offset learn and ETBS reserve health check only under authenticated workshop safing | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-EBCM-006` routine test | `UC-EBCM-007` |
| `REQ-EBCM-DIA-004` | SYS.2 | Report RXSWIN, part-number, calibration-signature and ETBS reserve-health DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified brake software | `REQ-CH-DIA-005`, UN R156 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-EBCM-005` RXSWIN check | `UC-EBCM-006`, `UC-EBCM-007` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, enable regen-to-friction blend 0.2–0.3 g with `ECU-PT-VCU`/`BMS`/`MCU`, dual `ECU-CH-PED` demand arbitration and ABS regen cut-out | `REQ-CH-VAR-001`; [Bosch ESP hev module](https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-EBCM-006` BEV blend validation | `UC-EBCM-004` |
| `REQ-EBCM-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable direct ASIL-D ADAS AEB/MRM gate with ISO 21448:2022 SOTIF confidence cancellation and periodic E2E/SecOC frames | `REQ-CH-VAR-002`, D2 G8 | ASIL-D / P0 | `REQ-CH-VAR-002`, `REQ-CH-SAF-004` | `STP-EBCM-004` SOTIF trigger injection | `UC-EBCM-005` |
| `REQ-EBCM-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure UN R13 Annex 13 ABS categories, Annex 21 directional/roll-over stability and two independent braking circuits each acting on at least two wheels via signed variant coding | `REQ-CH-VAR-003`; [GRVA-16-07e](https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-EBCM-007` heavy-vehicle test | `UC-EBCM-002`, `UC-EBCM-006` |
| `REQ-EBCM-VAR-004` | SWE.2 / SWE.3 | Preserve one signed variant-coding source of truth so merging `ABS`+`ESC`+`TCS`+`HSA` never drops any functional ID, safety goal, DTC ownership or `Implements` trace | `REQ-CH-VAR-004`; D2 G1 | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-EBCM-007` variant-matrix and trace audit | `UC-EBCM-007` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-IF-001` | SYS.2 / SWE.2 | Protect wheel/pedal/status PDUs with E2E Profile 5 (8-bit counter, 16-bit CRC poly 0x1021, implicit 16-bit Data ID, 3-byte overhead) and IMU/ADAS PDUs with Profile 4 (16-bit length, 16-bit counter, 32-bit CRC poly 0xF4ACFB13, 32-bit explicit Data ID, 12-byte header), little-endian | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; D2 G9 | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-EBCM-004` CRC/counter injection | `UC-EBCM-001`, `UC-EBCM-005` |
| `REQ-EBCM-IF-002` | SWE.2 / SWE.3 | Budget 64-byte CAN FD frames per D2 G9: P04 leaves up to 52 bytes for user data before SecOC freshness/MAC and PDU overhead; P05 leaves up to 61 bytes; on 8-byte Classic CAN only P05 fits (5 bytes user data), never P04 *(illustrative frame size)* | D2 G9; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-IF-001`, D2 G9 | `ITP-EBCM-008` bus-load and payload audit | `UC-EBCM-001`, `UC-EBCM-002` |
| `REQ-EBCM-IF-003` | SWE.1 | Publish `CH_EBCM_PressCmd` (bar), `CH_WSS_1..4` (rad/s), `CH_ESC_YawErr` (deg/s), `CH_EBCM_ActiveFlags`, `CH_VDC_TorqueLimit` (Nm) and `CH_EBCM_ReserveState` with explicit units, scaling and timeout supervision | D2 §6 `ECU-CH-EBCM` signal list | ASIL-D / P0 | `REQ-CH-IF-003`, D2 §6 | `ITP-EBCM-002` signal matrix check | `UC-EBCM-002`, `UC-EBCM-004` |
| `REQ-EBCM-IF-004` | SWE.1 | Accept `CA_AEB_DecelReq` (m/s²), `CA_MRM_SteerReq` (deg) and dual `CH_PED_Demand_a/b` (m/s²) only with valid E2E + SecOC and heartbeat <= 100 ms *(illustrative)*; ADAS timeout cancels ADAS authority only | `REQ-CH-IF-002`, `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-002`, `REQ-CH-IF-004` | `STP-EBCM-004` heartbeat loss | `UC-EBCM-005`, `UC-EBCM-007` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot cause unintended solenoid actuation or loss of wheel-speed sensing | UN R13-H Annex 6 §4.3 requires UN R10 compliance | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-EBCM-008` EMC chamber | `UC-EBCM-007` |
| `REQ-EBCM-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, 6 V cold-crank dip *(illustrative)* and jump-start without losing NvM calibration, ETBS reserve monitoring or entering an unsafe valve state | `REQ-CH-ENV-002`, ISO 26262-4 6.4.2 NOTE 3 | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-EBCM-009` supply transient bench | `UC-EBCM-006`, `UC-EBCM-007` |
| `REQ-EBCM-ENV-003` | SYS.2 / HWE | Feed EBCM critical rail from `PWR-LV-CRITICAL` independent of comfort shedding; one eFuse trip shall never remove both primary modulation and backup brake demand or ETBS reserve monitoring | `REQ-CH-ENV-003`, D2 G13 | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-EBCM-005` supply FMEA | `UC-EBCM-006` |
| `REQ-EBCM-ENV-004` | HWE / SWE.1 | Thermally derate pump duty above 105 C board temperature *(illustrative)* prioritising driver service braking over ADAS/comfort; pump shutdown shall never disable passive hydraulic braking | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-EBCM-007` thermal soak | `UC-EBCM-001`, `UC-EBCM-007` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Status gates follow [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `**Status**: Approved`, `**Implements**:` directives); local toolchain paths remain plain-code references only.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-EBCM-001` | UN R13-H 02 series (ABS Annex 6, ESC Annex 9 Part A, ETBS Annex 4 Part B and Annex 8), UN R140, FMVSS 126, UN R155/R156 | `REQ-CH-FUN-001`, `REQ-EBCM-SAF-004` | `ATP-EBCM-DOM-001` | Regulatory and Annex 8 completeness | **Status**: Approved |
| `SYS.1` | `SYS1-EBCM-001` | Item definition and safety goals `SG-CH-EBCM-001/002`, inheriting `ECU-CH-ESC`, `ABS`, `TCS`, `HSA` goals with FTTI and safe state | `REQ-EBCM-SAF-001`, `REQ-EBCM-PERF-003` | `ATP-EBCM-001`, `ATP-EBCM-002` | HARA, Type-0, Sine with Dwell, ETBS ladder | **Status**: Approved |
| `HAZ` | `HAZ-CH-EBCM-001` | Hazard: merged modulator fault or ETBS reserve exhaustion causes loss of service braking or unintended yaw torque; ASIL-D *(assumption pending OEM HARA)* | `REQ-EBCM-SAF-001`, `REQ-EBCM-SAF-004` | `ATP-EBCM-003`, `ATP-EBCM-004` | Hazard-to-goal trace, emergency operation tolerance interval | **Status**: Approved |
| `SYS.2` | `SYS2-EBCM-001` | Allocate 2–5 ms modulation, <= 10 ms estimation, 20 ms ETBS EMS, dual-inverted safety gate, E2E/SecOC and signed variant coding to `ECU-CH-EBCM` | `REQ-EBCM-FUN-001`..`004`, `REQ-EBCM-IF-001` | `STP-EBCM-001` | TSR allocation, timing, 4 functional IDs preserved | **Status**: Approved |
| `SYS.2` | `SYS2-EBCM-002` | Terminate UDS `0x27` / `0x29` in isolated diagnostics partition; HSM boot, SecOC freshness, OTA inhibition and ETBS safety concept per Annex 8 | `REQ-EBCM-SEC-001`..`004`, `REQ-EBCM-SAF-004` | `STP-EBCM-003` | TARA, Annex 8 FMEA/FTA/fallback evidence | **Status**: Approved |
| `HWE` | `HWE-EBCM-001` | Lockstep `AURIX TC4x`-class MCU, HSM, dual rail, solenoid/pump current feedback, pressure/IMU AFE, hardware watchdog, independent mechanical fallback | `REQ-EBCM-SAF-002`, `REQ-EBCM-ENV-001`..`004` | `STP-EBCM-005`, `STP-EBCM-009` | FMEDA, DFA, EMC, thermal, transient | **Status**: Approved |
| `SWE.1` | `SWE1-EBCM-001` | Software safety requirements: E2E P04/P05 checks, dual pedal divergence, yaw plausibility, ETBS reserve/warning ladder, dual-inverted valve enable, Dem reporting | `REQ-EBCM-SAF-003`, `REQ-EBCM-DIA-002`, `REQ-EBCM-IF-004` | `ITP-EBCM-001`, `UTP-EBCM-001` | SSR bidirectional trace, fault injection | **Status**: Approved |
| `SWE.2` | `SWE2-EBCM-001` / `ARCH-EBCM-001` | Partition 4 SWCs on AUTOSAR CP: `EbcmAbs_SW`, `EbcmEsc_SW`, `EbcmHyd_SW`, `EbcmSafety_SW`; RTE/VFB, E2E Transformer, SecOC, WdgM, Dem/Dcm | `REQ-EBCM-IF-002`, `REQ-EBCM-SAF-004`, `REQ-EBCM-VAR-004` | `ITP-EBCM-002`, `ITP-EBCM-008` | FFI, payload budget, trace preservation | **Status**: Approved |
| `SWE.3` | `SWE3-EBCM-001` / `MOD-EBCM-001` | Module design: `SlipEst_5ms`, `AbsPhase_2ms`, `YawCtrl_5ms`, `HydAlloc_2ms`, `EtbsEnergy_20ms`, `SafeGate_2ms`, `EbcmDiag_10ms` | `REQ-EBCM-FUN-002`, `REQ-EBCM-PERF-004`, `REQ-EBCM-DIA-003` | `UTP-EBCM-002`, `UTP-EBCM-003` | Control-flow, debounce, boundary values | **Status**: Approved |
| `SWE.4` | `SWE4-EBCM-001` | Code-level patterns: static allocation, bounded loops, MISRA C:2025 / CERT C, dual-inverted enable, E2E check before use, Dem reporting | `REQ-EBCM-SAF-003`, `REQ-EBCM-IF-001` | `UTP-EBCM-004` | Unit MC/DC, static analysis, compiler warnings | **Status**: Approved |

**Implements directives:** `SWE1-EBCM-001` **Implements**: `SYS2-EBCM-001`, `SYS2-EBCM-002`; `ARCH-EBCM-001` **Implements**: `SWE1-EBCM-001`; `MOD-EBCM-001` **Implements**: `ARCH-EBCM-001`; `SWE4-EBCM-001` **Implements**: `MOD-EBCM-001`. **Status**: Approved *(target gates pending OEM HARA, ETBS reserve sizing and HIL/track sign-off)*.

**Bidirectional closure:** `ATP` verifies `DOM`/`SYS.1`/`HAZ` intent against UN R13-H/R140/FMVSS 126 and HARA; `STP` verifies `SYS.2`/`HWE` allocation, Annex 8 safety concept and hardware mechanisms; `ITP` verifies `SWE.1`/`SWE.2` integration, E2E/SecOC, UDS and payload budgets; `UTP` verifies `SWE.3`/`SWE.4` runnables and defensive code.

```mermaid
flowchart LR
  DOM["DOM EBCM 001"] --> SYS1["SYS1 EBCM 001"]
  SYS1 --> HAZ["HAZ CH EBCM 001"]
  HAZ --> SYS2["SYS2 EBCM 001 to 002"]
  SYS2 --> HWE["HWE EBCM 001"]
  SYS2 --> SWE1["SWE1 EBCM 001"]
  SWE1 --> ARCH["ARCH EBCM 001"]
  ARCH --> MOD["MOD EBCM 001"]
  MOD --> SWE4["SWE4 EBCM 001"]
  ATP["ATP EBCM 001 to 007"] -. verifies .-> SYS1
  STP["STP EBCM 001 to 009"] -. verifies .-> HWE
  ITP["ITP EBCM 001 to 008"] -. verifies .-> ARCH
  UTP["UTP EBCM 001 to 004"] -. verifies .-> SWE4
```

### 4.1 E2E Profile 4 payload budget and functional-ID trace preservation (D2 G1/G9)

| Frame class | Cycle *(illustrative)* | Frame payload | E2E profile | E2E header | SecOC overhead *(illustrative)* | Payload left for signals | Safe reaction on protection failure |
|---|---|---|---|---|---|---|---|
| IMU / ADAS stability CAN FD | 2–5 ms | 64 bytes | P04 | 12 bytes | 4 + 8 bytes | 40 bytes | Cancel ADAS authority, retain driver braking |
| Wheel/pedal/hydraulic status CAN FD | 2–10 ms | 64 bytes | P05 | 3 bytes | 0–12 bytes | 49–61 bytes | Degrade affected wheel, yellow ABS/ESC lamp |
| ETBS reserve/EMS status CAN FD | 20 ms | 64 bytes | P05 or P04 | 3 or 12 bytes | 0–12 bytes | 40–61 bytes | Escalate warning ladder, low-energy emergency function |
| Classic CAN legacy / workshop channel | 10–20 ms | 8 bytes | **P05 only** | 3 bytes | 0 bytes | 5 bytes | P04 cannot fit; never configure P04 on 8-byte PDUs |

**Functional-ID trace ledger (D2 G1):** `ECU-CH-ABS` -> `SWC-CH-EBCM-ABS` slip/phase; `ECU-CH-ESC` -> `SWC-CH-EBCM-ESC` yaw/stability; `ECU-CH-TCS` -> `SWC-CH-EBCM-ESC` torque-truncation; `ECU-CH-HSA` -> `SWC-CH-EBCM-HYD` grade hold; `ECU-CH-VDC` remains a separate functional allocation whose set-points are gated by `EbcmSafety_SW`. DTC ownership (`C0035`–`C0050`, `C1095`, `C1A00`, `U0121`) and `ATP`/`STP` coverage stay bound to the originating functional IDs.

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (solenoid/pump driver with current sense, WSS driver, IMU/SAS driver) -> MCAL. No Ethernet or ZCU scheduling in the 2–5 ms modulation loop.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    ABS["SWC CH EBCM ABS"]
    ESC["SWC CH EBCM ESC"]
    HYD["SWC CH EBCM HYD"]
    SAF["SWC CH EBCM SAFETY"]
  end
  subgraph RTE["RTE and VFB"]
    E2ET["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM calibration and variant coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    WSSD["WSS pulse and current sense driver"]
    SOL["Solenoid and pump driver with current feedback"]
    IMUD["IMU SPI and SAS CAN driver"]
    CANFD["CAN FD chassis driver"]
  end
  CANFD --> E2ET --> SECOC --> VFB
  WSSD --> VFB
  IMUD --> VFB
  VFB <--> ABS
  VFB <--> ESC
  VFB <--> HYD
  VFB <--> SAF
  ABS -->|"slip and ABS ceiling"| HYD
  ESC -->|"yaw TCS HSA ADAS requests"| HYD
  HYD -->|"raw valve pump request and EMS"| SAF
  SAF -->|"guarded enable and PWM"| SOL
  SAF -->|"warning lamp and DTC"| DEM
  DEM <--> SAF
  DCM <--> SAF
  NVM <--> SAF
  WDG --> SAF
```

| SWC ID | Role | Inherited functional IDs | ASIL / partition | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-EBCM-ABS` | Wheel-speed/slip estimation, reference speed, mu and ABS full-cycling phases | `ECU-CH-ABS` | ASIL-D, CP | `Task_Est` 5 ms, `AbsPhase` 2 ms | 1.3 ms |
| `SWC-CH-EBCM-ESC` | Desired yaw, side-slip derivative, ESC/TCS/HSA interventions, ADAS AEB/MRM gate | `ECU-CH-ESC`, `ECU-CH-TCS`, `ECU-CH-HSA` | ASIL-D, CP | `Task_Ctrl` 2–5 ms | 1.6 ms |
| `SWC-CH-EBCM-HYD` | Valve/pump phase allocation, regen-to-friction blend, ETBS energy management | `ECU-CH-EBCM`, `ECU-CH-ESC` (pressures) | ASIL-D, CP | `Task_Hyd` 2 ms, `Task_Ems` 20 ms | 1.2 ms |
| `SWC-CH-EBCM-SAFETY` | Independent monitor, dual-inverted enable, E2E/SecOC/UDS/Dem gateway, warning ladder | All merged IDs | ASIL-D / SEC, lockstep monitor core | `Task_Safe` 2–5 ms + event UDS | 0.9 ms |

---

## 6. Per-SWC Design (4 SWCs)

Each SWC specifies its architecture, decision flowchart with explicit fail-safe branch, sequence diagram, interface/scheduling/calibration/failure-mode/DTC contract and `**Implements**:` / `**Status**: Approved` directives.

### 6.1 `SWC-CH-EBCM-ABS` — Wheel-Speed, Slip and ABS Phase Control

**Purpose:** convert four wheel-speed pulse trains into angular velocities, select a plausibilised reference speed, estimate slip/adhesion and execute ABS full cycling with sensor-anomaly detection by 10 km/h (15 km/h when non-rotation delays verification) per UN R13-H Annex 6.

```mermaid
flowchart LR
  P1["WSS FL pulse"] --> F1["Tooth debounce and period"]
  P2["WSS FR pulse"] --> F1
  P3["WSS RL pulse"] --> F1
  P4["WSS RR pulse"] --> F1
  F1 --> OMEGA["Four wheel omega"]
  OMEGA --> REF["Reference speed select high"]
  REF --> SLIP["Slip lambda and wheel accel"]
  SLIP --> ABS["ABS inlet hold outlet dump inlet build"]
  ABS --> OUT["Port CH_WSS_1 to 4 and CH_EBCM_ABS_Active"]
```

```mermaid
flowchart TD
  START["5 ms estimation and 2 ms phase runnable"] --> TOOTH{"Pulse period within max tooth gap"}
  TOOTH -->|"NO"| OPEN["Open or short suspect debounce"]
  OPEN --> DB{"Fault persistent over calibration debounce"}
  DB -->|"YES"| DTC["Set wheel DTC C0035 to C0050 and exclude wheel"]
  DB -->|"NO"| START
  TOOTH -->|"YES"| OMEGA["Compute omega and wheel accel"]
  OMEGA --> REF{"All 4 wheels plausible"}
  REF -->|"YES"| SEL["Reference speed = max wheel speed"]
  REF -->|"NO"| FALL["Reference speed = IMU longitudinal integration plus remaining wheels"]
  SEL --> SLIP{"Slip lambda above ABS limit"}
  FALL --> SLIP
  SLIP -->|"YES"| ABS["ABS full cycling with adhesion epsilon at least 0.75"]
  SLIP -->|"NO"| NORM["Graduated service brake"]
  DTC --> SAFE["Publish degraded sensor state to HYD and SAFETY"]
  ABS --> SAFE
  NORM --> SAFE
```

```mermaid
sequenceDiagram
  autonumber
  participant ISR as WSS pulse ISR
  participant ABS as SWC CH EBCM ABS
  participant HYD as SWC CH EBCM HYD
  participant SAF as SWC CH EBCM SAFETY
  ISR->>ABS: Capture 4 wheel pulse timestamps
  ABS->>ABS: Compute omega slip and reference speed
  ABS->>HYD: Wheel slip and ABS ceiling
  Note over ISR,SAF: Inject single wheel open circuit
  ISR-->>ABS: Zero pulses beyond debounce
  ABS->>SAF: Dem C0035 wheel fault and degraded state
  SAF->>HYD: Limit ABS to remaining 3 wheels and keep base braking
```

| Aspect | Specification |
|---|---|
| Inputs | Four WSS pulses, IMU longitudinal acceleration, pressure sensor feedback, pedal demand via VFB |
| Outputs | `CH_WSS_1..4` (rad/s), `CH_EBCM_ABS_Active`, ABS ceiling and phase request to `HYD`, sensor state to `SAFETY` |
| Scheduling | 1 ms pulse ISR, 5 ms estimation, 2 ms ABS phase *(illustrative)*; WCET 1.3 ms *(illustrative)* |
| Calibration | Wheel radius, pole tooth count, slip lambda threshold, sensor-anomaly debounce, ABS low-speed inhibit 15 km/h *(illustrative)*, epsilon >= 0.75 (sourced) |
| Failure modes | WSS open/short, diameter mismatch, tooth gap dropout, pump timeout |
| DTC / UDS | `C0035`–`C0050`, `C0055`, `C1095` *(illustrative)*; `0x19`, `0x31` valve self-test in SERVICE |

**Implements:** `SWE1-EBCM-001`, `REQ-EBCM-FUN-001`, `REQ-EBCM-DIA-002`. **Status**: Approved *(pending track/HIL sign-off)*.

### 6.2 `SWC-CH-EBCM-ESC` — Yaw Stability, TCS/HSA Merge and ADAS Gate

**Purpose:** compute desired yaw and side-slip derivative, generate ESC differential pressure plus TCS/HSA interventions, and gate ADAS AEB/MRM requests with SOTIF confidence cancellation.

```mermaid
flowchart LR
  OMEGA["Wheel omega and slip"] --> DES["Desired yaw rate model"]
  IMU["Direct yaw rate and accel"] --> ERR["Yaw error and side slip derivative"]
  SAS["Steering angle"] --> DES
  DES --> ERR
  ERR --> ESC["ESC differential brake request"]
  SLIP["Drive wheel slip"] --> TCS["TCS torque cut and brake diff"]
  GRADE["Grade and standstill"] --> HSA["HSA hold pressure"]
  CA["CA AEB MRM SecOC P04"] --> SOTIF{"ODD and confidence valid"}
  SOTIF -->|"YES"| ESC
  SOTIF -->|"NO"| CANCEL["Cancel ADAS request only"]
  ESC --> HYD["SWC CH EBCM HYD"]
  TCS --> HYD
  HSA --> HYD
  CANCEL --> HYD
```

```mermaid
flowchart TD
  IN["5 ms stability runnable"] --> PLAUS{"IMU and steering plausible"}
  PLAUS -->|"NO"| SAFE["Disable ESC yaw and ADAS gate keep ABS and base brake"]
  PLAUS -->|"YES"| SPD{"Speed above 20 km/h and not reverse"}
  SPD -->|"NO"| HSA{"Grade standstill and launch hysteresis"}
  HSA -->|"YES"| HOLD["HSA hold pressure request"]
  HSA -->|"NO"| NORM["No stability intervention"]
  SPD -->|"YES"| YERR{"Yaw error above ESC deadband"}
  YERR -->|"YES"| SOTIF{"ADAS request ODD confidence and SecOC valid"}
  SOTIF -->|"YES"| ADASREQ["Combine ADAS MRM with ESC yaw moment"]
  SOTIF -->|"NO"| DRVYAW["Driver-only ESC yaw moment"]
  YERR -->|"NO"| TCSCHK{"Drive wheel slip above TCS limit"}
  TCSCHK -->|"YES"| TCSREQ["Torque cut and inner rear brake"]
  TCSCHK -->|"NO"| NORM
  SAFE --> OUT["Publish request set to HYD and SAFETY"]
  HOLD --> OUT
  ADASREQ --> OUT
  DRVYAW --> OUT
  TCSREQ --> OUT
  NORM --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant IMU as IMU and SAS
  participant ESC as SWC CH EBCM ESC
  participant E2E as SWC CH EBCM SAFETY
  participant HYD as SWC CH EBCM HYD
  IMU->>ESC: Direct yaw rate steering angle wheel omega
  E2E->>ESC: Validated CA MRM request and confidence DID
  ESC->>ESC: Desired yaw model and differential brake request
  ESC->>HYD: ESC yaw moment and ABS ceiling constraint
  Note over IMU,HYD: Inject SOTIF confidence drop during MRM
  E2E->>ESC: Confidence below threshold and ODD exit
  ESC->>HYD: Cancel MRM request and keep driver ESC stability
```

| Aspect | Specification |
|---|---|
| Inputs | Wheel omega/slip, direct yaw rate/lateral/longitudinal accel, steering angle, `CA_AEB_DecelReq`, `CA_MRM_SteerReq`, ODD/confidence DID |
| Outputs | ESC differential pressure request, TCS torque cut/brake diff, HSA hold command, `CH_ESC_YawErr`, ADAS cancellation flag |
| Scheduling | `Task_Ctrl` 2–5 ms *(illustrative)*; WCET 1.6 ms *(illustrative)* |
| Calibration | Desired-yaw model, ESC enable > 20 km/h (sourced UN R13-H Annex 9 Part A 2.2.2), startup plausibility <= 2 min, SOTIF confidence cut-off, HSA hysteresis *(illustrative)* |
| Failure modes | IMU bias, yaw model mismatch, stale ADAS request, TCS/ESC conflict, HSA stuck hold |
| DTC / UDS | `C1145`, `C0055`, `U0293` *(illustrative)*; `0x19`, `0x22` confidence DID |

**Implements:** `SWE1-EBCM-001`, `REQ-EBCM-FUN-002`, `REQ-EBCM-FUN-004`. **Status**: Approved *(pending SOTIF and track sign-off)*.

### 6.3 `SWC-CH-EBCM-HYD` — Hydraulic Allocation, Regen Blend and ETBS Energy Management

**Purpose:** allocate valve/pump phases from ABS/ESC/TCS/HSA requests, blend regen-to-friction deceleration, and run the ETBS Energy Management System with reserve counting and warning-ladder triggers.

```mermaid
flowchart LR
  ABS["ABS ceiling and phases"] --> ARB["Hydraulic authority arbiter"]
  ESC["ESC yaw TCS HSA requests"] --> ARB
  REG["ECU PT VCU regen availability"] --> BLEND["Regen to friction blend"]
  ARB --> BLEND
  BLEND --> PHASE["Valve duty and pump phase table"]
  RES["ETBS reserve state"] --> EMS["EMS 8 plus 1 and warning ladder"]
  EMS --> PHASE
  PHASE --> SAF["SWC CH EBCM SAFETY"]
```

```mermaid
flowchart TD
  START["2 ms hydraulic and 20 ms EMS runnable"] --> ABS{"ABS ceiling active"}
  ABS -->|"YES"| LOCK["Lock wheel slip ceiling first"]
  ABS -->|"NO"| ESC{"ESC yaw request active"}
  ESC -->|"YES"| YAW["Allocate individual wheel differential pressure"]
  ESC -->|"NO"| REG{"Regen available and ABS inactive"}
  REG -->|"YES"| BLEND["Split regen and friction up to 0.2 to 0.3 g"]
  REG -->|"NO"| FRIC["Full friction braking"]
  LOCK --> EMS{"Reserve supports next full application"}
  YAW --> EMS
  BLEND --> EMS
  FRIC --> EMS
  EMS -->|"NO"| WARN["Red warning then acoustic within 60 s then low energy emergency to 20 km/h"]
  EMS -->|"YES"| PUMP["Valve and pump phase request to SAFETY"]
  WARN --> PUMP
```

```mermaid
sequenceDiagram
  autonumber
  participant VCU as ECU PT VCU
  participant HYD as SWC CH EBCM HYD
  participant SAF as SWC CH EBCM SAFETY
  participant EMS as ETBS energy storage
  VCU->>HYD: Regen availability and torque cap E2E P05
  HYD->>HYD: Blend regen plus friction with ABS ceiling
  HYD->>SAF: Valve and pump phase request
  Note over VCU,EMS: Inject 8 full applications then reserve depletion
  EMS-->>HYD: Reserve below secondary braking threshold
  HYD->>SAF: Red warning and acoustic ramp request
  HYD->>SAF: Low energy emergency deceleration target to 20 km/h
  SAF->>SAF: Escalate warning ladder and command emergency ramp
```

| Aspect | Specification |
|---|---|
| Inputs | ABS ceiling/phases, ESC/TCS/HSA requests, regen availability from `ECU-PT-VCU`, ETBS reserve/voltage/temperature, pressure feedback |
| Outputs | Raw valve duty/pump request to `SAFETY`, regen-friction split, `CH_EBCM_ReserveState`, red/acoustic/emergency flags |
| Scheduling | `Task_Hyd` 2 ms, `Task_Ems` 20 ms *(illustrative)*; WCET 1.2 ms *(illustrative)* |
| Calibration | Valve phase timing, pump duty/thermal derate at 105 C *(illustrative)*, regen blend 0.2–0.3 g (sourced production envelope), reserve sizing 8+1 applications (sourced UN R13-H 02), warning/acoustic/emergency timers |
| Failure modes | Integrated modulator pump/valve fault, regen cut-out latency, reserve aging/cold derate, EMS counter drift |
| DTC / UDS | `C1095` pump motor fault, `C1A00` ETBS reserve/EMS fault *(illustrative)*; `0x19`, `0x31` pump prime and reserve health RID |

**Implements:** `SWE1-EBCM-001`, `REQ-EBCM-SAF-004`, `REQ-EBCM-VAR-001`. **Status**: Approved *(pending ETBS reserve rig sign-off)*.

### 6.4 `SWC-CH-EBCM-SAFETY` — Independent Gate, Diagnostics and Warning Ladder

**Purpose:** act as the independent ASIL-D safety monitor and communication/diagnostics gateway: check E2E/SecOC, pedal divergence, valve current feedback and ETBS warning ladder; gate every solenoid/pump enable with dual-inverted words; manage UDS/Dem/Dcm/NvM and signed variant coding.

```mermaid
flowchart LR
  REQ["Raw valve pump request"] --> MON{"Independent monitor core check"}
  E2E["E2E P04 P05 and SecOC status"] --> MON
  PED["Dual pedal demand"] --> MON
  CUR["Valve and pump current"] --> MON
  EMS["ETBS warning ladder"] --> MON
  MON -->|"PASS"| EN["Dual inverted enable words and PWM"]
  MON -->|"FAIL"| SAFE["Clear enables passive hydraulic fallback and warnings"]
  DCM["UDS 0x27 0x29 0x19 0x31"] --> AUTH{"Authenticated and stationary"}
  AUTH -->|"YES"| NVM["Signed calibration and RXSWIN"]
  AUTH -->|"NO"| NEG["Negative response and security log"]
```

```mermaid
flowchart TD
  IN["2 to 5 ms safety gate"] --> E{"E2E and SecOC valid"}
  E -->|"NO"| LIMP["Clear enables fail silent modulation retain passive hydraulic brake"]
  E -->|"YES"| P{"Dual pedal divergence within limit"}
  P -->|"NO"| LIMP
  P -->|"YES"| S{"Sensor and valve current plausible"}
  S -->|"NO"| DEG["Degrade modulation yellow ABS ESC lamp"]
  S -->|"YES"| R{"Reserve warning state"}
  R -->|"RED"| LADDER["Red lamp acoustic and low energy emergency function"]
  R -->|"OK"| PASS["Dual inverted enable words pass"]
  LIMP --> DTC["Dem event and freeze frame"]
  DEG --> DTC
  LADDER --> DTC
```

```mermaid
sequenceDiagram
  autonumber
  participant HYD as SWC CH EBCM HYD
  participant SAF as SWC CH EBCM SAFETY
  participant SOL as Solenoid and pump driver
  participant DCM as Dcm UDS
  HYD->>SAF: Raw valve and pump request
  SAF->>SAF: E2E pedal sensor current and monitor check
  SAF->>SOL: Dual inverted guarded enable and PWM
  Note over HYD,DCM: Inject valve current above expected band
  SOL-->>SAF: Current feedback out of range
  SAF->>SOL: Clear enable words and disable modulation
  SAF->>DCM: Dem C1095 plus freeze frame and yellow lamp
  DCM-->>SAF: 0x19 fault read in workshop session
```

| Aspect | Specification |
|---|---|
| Inputs | Raw valve/pump request, E2E/SecOC status, dual pedal demand, valve/pump current, IMU/sensor state, ETBS warning ladder, UDS requests |
| Outputs | Guarded PWM enables, yellow/red/acoustic warning drives, Dem events, DID/RID responses, RXSWIN |
| Scheduling | `Task_Safe` 2–5 ms on lockstep monitor core + event UDS *(illustrative)*; WCET 0.9 ms *(illustrative)* |
| Calibration | Dual-inverted magic words, pedal divergence > 10 percent / 30 ms *(illustrative)*, valve current limits, warning ladder timers |
| Failure modes | Lockstep/wdt fault, dual-inverted enable corruption, E2E/SecOC replay, bus-off, diagnostic flood |
| DTC / UDS | `B1342`, `C1095`, `C1A00`, `U0100`, `U0121`, `U0293` *(illustrative)*; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` |

**Implements:** `SWE1-EBCM-001`, `REQ-EBCM-SAF-003`, `REQ-EBCM-DIA-001`, `REQ-EBCM-VAR-004`. **Status**: Approved *(pending HARA/HIL sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC *(illustrative)* | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `C0035`–`C0050` | Per-wheel WSS open/short or pulse anomaly | `ABS` | Exclude wheel, degrade ABS, keep base braking, yellow lamp | `0x19` freeze frame |
| `C0055` | Wheel-speed plausibility / diameter mismatch | `ABS`, `ESC` | Disable ESC yaw model, retain ABS and base braking | `0x19`, `0x22` wheel DID |
| `C1145` | IMU yaw-rate offset / SPI E2E failure | `ESC`, `SAFETY` | Disable ESC stability, retain ABS | `0x19`, `0x31` offset learn in SERVICE |
| `C1095` | Hydraulic pump motor / valve electrical fault | `HYD`, `SAFETY` | Inhibit modulation, passive hydraulic fallback, yellow lamp | `0x19`, `0x31` valve/pump RID in SERVICE |
| `C1A00` | ETBS electrical energy reserve / EMS fault or warning-ladder activation | `HYD`, `SAFETY` | Red warning + acoustic <= 60 s + low-energy emergency to <= 20 km/h within 60 s | `0x19`, `0x22` reserve-health DID |
| `U0100` / `U0121` / `U0293` | Lost communication with pedal/VCU, VDC or ADAS node | `SAFETY` | Cancel affected authority, preserve driver service braking | `0x19`, `0x14` |
| `B1342` | ECU internal lockstep / watchdog / dual-inverted enable fault | `SAFETY` | Fail-silent modulation, passive hydraulic braking, yellow lamp | `0x19`, `0x14` |

**UDS service separation:** `0x27` SecurityAccess (seed-and-key) and `0x29` Authentication (APCE certificate / ACR challenge-response) are distinct services in [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-26); neither is a substitute for the other, and safety-critical actuator routines additionally require stationary workshop safing.

### 7.1 SWE.3 / SWE.4 code-level pattern (MISRA C:2025 / CERT C oriented)

```c
#include "E2E.h"
#include "Dem.h"
#include "Ebcm_Types.h"

#define EBCM_NUM_VALVES       (8U)
#define EBCM_ENABLE_MAGIC     (0xA55AU)
#define EBCM_ENABLE_INVERSE   (0x5AA5U)
#define EBCM_OK               (0U)
#define EBCM_NOT_OK           (1U)

static uint16 Ebcm_EnableWord;
static uint16 Ebcm_EnableInvWord;

static void Ebcm_ClearEnable(void)
{
    Ebcm_EnableWord = 0U;
    Ebcm_EnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Ebcm_SafeGate_2ms(const Ebcm_RawReqType *req,
                        const Ebcm_PlhType *plh,
                        uint16 e2e_status,
                        uint8 etbs_warning_state,
                        const uint16 valve_current[EBCM_NUM_VALVES])
{
    uint8 idx;
    uint8 ret = EBCM_OK;

    if ((req == NULL_PTR) || (plh == NULL_PTR) || (valve_current == NULL_PTR)) {
        Ebcm_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_EBCM_B1342, DEM_EVENT_STATUS_FAILED);
        return EBCM_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (plh->SensorState != EBCM_SENSORS_OK)) {
        Ebcm_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_EBCM_SENSOR, DEM_EVENT_STATUS_FAILED);
        return EBCM_NOT_OK;
    }
    for (idx = 0U; idx < EBCM_NUM_VALVES; ++idx) {
        if ((req->ValveDuty[idx] > EBCM_DUTY_MAX) ||
            (valve_current[idx] > EBCM_CURRENT_MAX)) {
            ret = EBCM_NOT_OK;
            break;
        }
    }
    if (ret == EBCM_OK) {
        Ebcm_EnableWord = EBCM_ENABLE_MAGIC;
        Ebcm_EnableInvWord = EBCM_ENABLE_INVERSE;
    } else {
        Ebcm_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_EBCM_VALVE, DEM_EVENT_STATUS_FAILED);
    }
    /* etbs_warning_state escalates warning ladder in Ebcm_EmsWarning_20ms */
    return ret;
}
```

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **G1 — production ESC/BBW packaging vs 22 discrete `ECU-CH-*` boxes.** Production passenger-car braking consolidates hydraulic ABS, TCS, ESC and hill-hold into one electronic brake control module; discrete `ABS`, `ESC`, `TCS`, `HSA` metal ECUs in the 153-ID catalogue are a functional decomposition, not a modern BOM ([D2 web-evidence §4 G1](../web-evidence/02-chassis-braking-dynamics.md); [Bosch ESP hev module](https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module), accessed 2026-12-26). A public NHTSA technical service bulletin explicitly describes the EBCM as supplying voltage to solenoid valves and the pump motor while executing Dynamic Rear Proportioning, Hill Hold Start Assist and Intelligent Brake Assist from brake-pedal-position, wheel-speed and multi-axis acceleration inputs ([NHTSA TSB MC-10159602-9999](https://static.nhtsa.gov/odi/tsbs/2017/MC-10159602-9999.pdf), accessed 2026-12-26), confirming the merged functional boundary. `ECU-CH-EBCM` is therefore the production packaging anchor, with §4.1 trace ledger preserving every functional ID's safety goals, DTC ownership and `ATP`/`STP` coverage.
- **G2 — BBW redundancy topologies must map to real independent hardware.** Production spans (a) electromechanical brake booster plus regenerative-capable ESC with mutual fallback, where full autonomous pressure builds in about 120 ms, supporting force up to 6.2 kN, 9.8–16 V and <= 450 W motor power; (b) integrated power brake plus redundant brake unit (up to 0.3 g recuperation, up to 150 ms time-to-lock); (c) first-generation electro-hydraulic BBW with hydraulic fallback preserving driver braking on complete electrical loss; and (d) dry EMB Main Center Control Unit + redundant Backup Center Control Unit + four Wheel Control Units over CAN FD ([Bosch iBooster technical characteristics](https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf), [Bosch IPB](https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake), [Continental brake dossier](https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future), [SAE 2026-01-0801](https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801), accessed 2026-12-26). `REQ-EBCM-SAF-002` refuses decomposition credit without verified independence of supply, clock, bus and actuator path plus dependent-failure analysis per [ISO 26262-9:2018 Table 1 and Clause 7](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).
- **UN R13-H 02 ETBS is a hard requirement for electrical-only service braking.** Eight full applications plus a ninth secondary, red warning, acoustic <= 60 s after red, and a low-energy emergency function reducing speed to <= 20 km/h within 60 s after acoustic, plus Annex 8 FMEA/FTA/fallback/verification plans ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26). `REQ-EBCM-SAF-004`, `ETBS_EMERGENCY` state and `C1A00` implement this ladder rather than assuming hydraulic fallback always exists.
- **G9 — E2E Profile 4 payload budget.** Profile 4 header is 12 bytes (16-bit length, 16-bit counter, CRC-32 poly 0xF4ACFB13, 32-bit Data ID) supporting up to 4096 bytes user data; Profile 5 header is 3 bytes (8-bit counter, CRC-16 poly 0x1021, implicit 16-bit Data ID) ([AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26). Independent E2E engineering guidance likewise notes that the 12-byte P04 header consumes 19–60 percent of 20–64-byte CAN FD payloads whereas P05's 3-byte header is under 5 percent of a 64-byte frame ([AUTOSAR E2E Profile 5 overview](https://piembsystech.com/autosar-e2e-profile-5), accessed 2026-12-26). On 64-byte 2–5 ms chassis CAN FD frames with SecOC, P04 leaves 40 bytes for signals vs 49–61 for P05; P04 cannot fit 8-byte Classic CAN frames. E2E is detection only; MaxDeltaCounter, timeout and reaction are consumer obligations.
- **G11 / ISO 26262-4 6.4.2 NOTE 3.** The blanket 10–20 ms FTTI is *(illustrative)*; a BBW safety mechanism depending on power supply invokes an emergency operation tolerance time interval when the safe state cannot be reached within FTTI ([ISO 26262-4:2018](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26). Per-safety-goal FDTI/FRTI allocation and HIL verification remain open.
- **ESC regulatory exclusions.** UN R13-H Annex 9 Part A 2.2 excludes ESC below 20 km/h, reverse, driver disable and the first <= 2 minutes of start-up plausibility; FMVSS 126 S5.1.3 requires ESC activatable when ABS or TCS is active ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), [eCFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26). Both are encoded in `SWC-CH-EBCM-ESC` decision logic.

## References

All sources accessed **2026-12-26**:

1. [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) and [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) — G1, G2, G3, G9, G11, G13; §1.1, §1.2, §3.
2. [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`WEB-A4`, `SAFETY-ISLAND`, `AURIX TC4x`, `CAN FD`, `ASIL-D`).
3. UN R13-H 02 series (EU 2026/502, ETBS, ABS Annex 6) — https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng ; 2015 consolidated text (§2.25, Annex 9 Part A) — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29 ; UNECE R140 — https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R140e.pdf
4. US eCFR 49 CFR 571.126 FMVSS 126 — https://www.ecfr.gov/current/title-49/section-571.126 ; UNECE GRVA-16-07e EBS two-circuit principles — https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf ; UN R13 Rev.9 — https://unece.org/sites/default/files/2024-03/R013r9e.pdf
5. ISO 26262-4:2018 (6.4.2 NOTE 3) — https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf ; ISO 26262-5:2018 — https://www.iso.org/standard/68387.html ; ISO 26262-9:2018 (Clause 5.4.9, Table 1, Clause 7) — https://www.iso.org/standard/68391.html ; FIT/FMEDA summary — https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf
6. ISO 21448:2022 SOTIF — https://www.iso.org/standard/77490.html ; ISO/SAE 21434:2021 — https://www.iso.org/standard/70918.html ; ISO 14229-1:2026 — https://www.iso.org/standard/87962.html ; UN R156 01 series — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf
7. AUTOSAR FO R24-11 E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf ; AUTOSAR CP R26-11 E2E Library — https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf
8. Production BBW/ESC packaging references: https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf ; https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module ; https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake ; https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future ; https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801 ; https://thebrakereport.com/gm-engineers-develop-analysis-tool-for-brake-by-wire-systems ; NHTSA EBCM technical service bulletin (solenoid/pump supply, hill start assist, intelligent brake assist) — https://static.nhtsa.gov/odi/tsbs/2017/MC-10159602-9999.pdf ; Brake-by-wire review (IPB primary + RBU redundant topology) — https://psecommunity.org/wp-content/plugins/wpor/includes/file/2304/LAPSE-2023.35072-1v1.pdf
9. Secondary E2E overhead corroboration — https://piembsystech.com/autosar-e2e-profile-5
10. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Diagram standard ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).

## Gaps and Calibration Ledger

- OEM HARA, `SG-CH-EBCM-001/002`, per-goal FTTI/FDTI/FRTI, emergency operation tolerance interval and active redundancy topology election are not public: ASIL-D numeric targets, 10–20 ms FTTI and any `B(D)+B(D)` decomposition are *(illustrative)* / *(assumption)* pending DFA.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, CAN FD frame sizes, task periods/WCET, pump duty derate at 105 C, regen blend transitions, valve timing, pedal divergence debounce and power/memory figures are *(illustrative)* / *(assumption)*.
- Open integration items: ETBS reserve sizing for 8+1 applications with cold/ageing derate, red/acoustic/emergency timer calibration, exact PDU-to-E2E-profile map and MaxDeltaCounter table, DoIP gateway routing, and formal `Implements` boundary between `ECU-CH-EBCM` and `ECU-CH-VDC` / `ECU-CH-BBW` / `ECU-CH-BBW-RED`.

