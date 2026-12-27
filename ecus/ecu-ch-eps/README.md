# ECU-CH-EPS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-eps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-eps.md).

# ECU-CH-EPS — Electric Power Steering: Per-ECU V-Model Deep Dossier

**Status:** Active derivation (baseline `2026-12-26`)  
**Canonical ID:** `ECU-CH-EPS` (USER-17) · **Domain:** D2 Chassis, Braking & Dynamics  
**Lineage:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [D2 V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [153-ID master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [01d README](../README.md)  
**Toolchain reference (plain-code only):** Spec Kit + `spec-kit-v-model` v0.7.2 ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP` with `**Status**: Approved` gates. No local-only toolchain paths are linked.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-CH-EPS` is the dedicated safety-island electric power steering controller. It converts driver column torque and steering-angle measurements, plus bounded lateral-assist requests from ADAS/lane-keeping functions, into a three-phase permanent-magnet motor torque command through a monitored inverter. The mechanical steering column and rack remain the primary torque path: on any detected safety-relevant fault the ECU performs a controlled **assist fade-out** rather than an abrupt torque step, leaving the driver with a purely mechanical linkage and a red or yellow warning in accordance with UN R79 paragraphs 5.3.1.3, 5.3.2.1, 5.4.1.1 and 5.4.2.1 ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26).

Four cooperating AUTOSAR Classic Platform software components implement the item:

| SWC ID | Role | ASIL target *(illustrative pending OEM HARA)* |
|---|---|---|
| `SWC-CH-EPS-TORQ` | Dual angle / torque sensor plausibility and redundancy | ASIL D |
| `SWC-CH-EPS-ASSIST` | Steering-assist torque control, return-to-centre, damping | ASIL D |
| `SWC-CH-EPS-MCTR` | Motor current control, inverter safing, thermal protection | ASIL D |
| `SWC-CH-EPS-ADAS` | LKA / ADAS torque arbitration, E2E / SecOC and diagnostics | ASIL D *(candidate `B(D)+B(D)` pending DFA)* |

The baseline safety goal for unintended steering assist is ASIL D: a published column-drive EPS HARA rates "Unintended Steering Assist" as ASIL D and uses fault testing to define the fault-tolerant time interval ([IEEE SysCon 2013](https://doi.org/10.1109/syscon.2013.6549952), accessed 2026-12-26). A public generic steer-by-wire functional safety assessment likewise assigns ASIL D to unintended self-steering, insufficient lateral motion, loss of lateral motion control and intermittent response to driver input, deriving 81 functional safety requirements and 145 candidate DTCs ([NHTSA DOT HS 812 576](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf), accessed 2026-12-26).

### 1.2 Placement gates G1–G5

| Gate | Question | Decision for `ECU-CH-EPS` | Evidence / consequence |
|---|---|---|---|
| `G1` | Safety-critical closed loop with shortest vehicle FTTI? | **Pass — retain EDGE-LOCAL / `SAFETY-ISLAND`** | Unintended assist is ASIL D with a fault-tolerant interval in the tens of milliseconds *(illustrative)*; no HPC or zone gateway in the torque loop ([IEEE SysCon 2013](https://doi.org/10.1109/syscon.2013.6549952), accessed 2026-12-26). |
| `G2` | Can the function migrate into a ZCU? | **Fail for primary path** | ZCU hosting would require certifying shared compute to ASIL D or a hardware-isolated ASIL-D partition plus independent power/clock; the catalogue retains `EDGE` ([master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), accessed 2026-12-26). |
| `G3` | Does the function need high-performance ADAS compute? | **Fail — no perception on this ECU** | Lane/trajectory perception stays on `ECU-AD-LKA` / `ECU-CH-CA` in `HPC-ADAS`; only bounded torque requests arrive on the direct safety channel. |
| `G4` | Safety redundancy or OEM variant portability requiring shared/isolated capacity? | **Pass — direct ADAS safety channel** | Baseline D2 placement notes a direct ASIL-D channel from ADAS into `EPS`, with SecOC + E2E and an independent watchdog path ([D2 §1.2](../domains/02-chassis-braking-dynamics.md), accessed 2026-12-26). |
| `G5` | Mechanical / actuator co-location and fail-safe physical path? | **Pass — column-mounted ECU** | Co-location with torque/angle sensors and the assist motor minimises analogue lead length and preserves the mechanical column fallback required by UN R79 5.3.2.1 ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26). |

```mermaid
flowchart TD
  VEH["Vehicle lateral control intent DOM SYS.1"] --> G1["G1 FTTI and ASIL D loop check"]
  G1 -->|"Short FTTI"| EDGE["SAFETY-ISLAND EDGE-LOCAL retention"]
  G1 -->|"Long FTTI"| G2["G2 ZCU migration check"]
  G2 -->|"No hardware isolation"| REJ["Reject migration"]
  G2 -->|"Isolated ASIL D partition"| ZCU["Optional ZCU co-host for non-safety assist comfort"]
  EDGE --> G3["G3 High-performance perception needed"]
  G3 -->|"No"| G4["G4 Direct ADAS safety channel and variant portability"]
  G4 -->|"VAR-PSUV-001"| DIRECT["Direct ASIL D ADAS torque channel"]
  G4 -->|"VAR-CEV-001"| MANUAL["Driver assist only no ADAS channel"]
  DIRECT --> G5["G5 Actuator and mechanical fallback co-location"]
  MANUAL --> G5
  G5 --> ECU["ECU-CH-EPS column mounted"]
  ECU --> SAFE["Assist fade-out mechanical linkage retained"]
```

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Baseline value | Qualification |
|---|---|---|
| Host | `SAFETY-ISLAND`, column-mounted `EDGE-LOCAL` | [master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), accessed 2026-12-26 |
| SoC class | AURIX TC4x-class dual-core lockstep safety MCU with hardware safety monitor and HSM *(illustrative selection)* | [master catalogue §1](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), accessed 2026-12-26 |
| Stack | AUTOSAR CP R24-11, CAN FD, direct ADAS safety channel, E2E Library / E2E Transformer, SecOC, UDS ISO 14229-1, SecAccess `0x29`, DoIP gateway *(illustrative configuration)* | [AUTOSAR CP SWS E2ELibrary](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [AUTOSAR CP SWS SecOC](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26 |
| Safety target | ASIL D; FTTI <= 20 ms *(illustrative)*; safe state = controlled assist fade-out with mechanical linkage retained | [IEEE SysCon 2013](https://doi.org/10.1109/syscon.2013.6549952), accessed 2026-12-26; *(illustrative FTTI)* |
| Electrical | 12 V nominal; operating 9–16 V *(illustrative)*; cold-crank dip to 6 V *(illustrative)*; peak motor phase 80 A *(illustrative)*; quiescent <= 2 mA *(assumption)* | *(illustrative)* / *(assumption)* pending OEM E/E specification |
| Thermal | Ambient -40 to +85 C *(illustrative)*; inverter junction derate from 105 C and safing trip at 150 C *(illustrative)*; continuous assist derated under low voltage / high temperature *(assumption)* | *(illustrative)* / *(assumption)* |
| EMC / environment | UN R10 EMC, ISO 16750 load dump and vibration, LV 124 component tests *(assumption of applicable test profile)* | *(assumption)* pending OEM validation plan |

```mermaid
flowchart LR
  DRV["Driver hands and steering wheel"] --> COL["Mechanical column and rack"]
  TS_A["Redundant torque sensor channel A"] --> ADC["Dual ADC and sensor interface"]
  TS_B["Redundant torque sensor channel B"] --> ADC
  AN_A["Angle sensor channel A"] --> ADC
  AN_B["Angle sensor channel B"] --> ADC
  ADC --> MCU["Lockstep safety MCU AURIX TC4x class"]
  MCU --> MON["Independent hardware safety monitor and dual inverted enable"]
  MCU --> INV["Three phase MOSFET inverter and gate driver"]
  INV --> CUR["Phase current shunts and desat detection"]
  CUR --> MON
  INV --> MTR["Assist motor on column or rack"]
  MTR --> COL
  CAN["CAN FD chassis backbone"] --> COM["CAN FD transceiver and E2E SecOC"]
  DAS["Direct ADAS safety channel"] --> COM
  COM --> MCU
  SUP["12 V supply eFuse and independent monitor feed"] --> PMIC["Power supply and voltage supervision"]
  PMIC --> MCU
  PMIC --> INV
  MON --> SAFE["Safing relay and assist fade out path"]
  SAFE --> INV
  MCU --> DIAG["UDS DoIP diagnostic gateway and cluster telltale"]
```

### 1.4 Variant applicability

| Variant | Configuration | Safety / gate impact |
|---|---|---|
| `VAR-CEV-001` (cost-efficient vehicle) | Single assist map, reduced peak assist *(illustrative)*, no direct ADAS channel, no RWS coordination, CAN FD only | G1 + G5 only; ASIL D mechanical fallback retained; `SWC-CH-EPS-ADAS` compiled out or QM stub |
| `VAR-PSUV-001` (premium SDV / ADS) | Full four-SWC build, direct ASIL-D ADAS torque channel, SOTIF ODD / confidence supervision, `VDC`/`RWS` yaw coordination, dual-supply option | G1 + G4 + G5; SecOC + E2E on direct channel; DFA required before any decomposition claim |
| `VAR-CVAN-001` (commercial van) | Higher rack-load assist map, crosswind compensation, revised thermal derate curve and end-stop damping *(illustrative)* | G1 + G5; calibration set selected by variant DID `0xF190` *(illustrative)*; same ASIL D safety monitor |

---

## 2. Use-Case Catalogue (>= 5)

| Use-case ID | Scenario | Actor / trigger | Functional chain | Safe state / warning | Trace |
|---|---|---|---|---|---|
| `UC-EPS-001` | Low-speed parking and city assist | Driver column torque | `TORQ` -> `ASSIST` -> `MCTR` -> assist motor; speed-dependent boost | Assist fade-out, mechanical steering retained | `REQ-EPS-FUN-001`; `UC-CH-008` |
| `UC-EPS-002` | High-speed stability and active return-to-centre | Driver release at > 80 km/h *(illustrative)* | `TORQ` angle centreing -> `ASSIST` return/damping -> `MCTR` | Reduced assist with red/yellow tell-tale on fault | `REQ-EPS-FUN-001`; `REQ-CH-FUN-003` |
| `UC-EPS-003` | Lane-keeping / automated lane-centring torque sharing | `ECU-AD-LKA` / `ECU-CH-CA` | `ADAS` E2E + SecOC -> torque arbitration -> `ASSIST` -> `MCTR` | Cancel ADAS torque on timeout, ODD loss or driver override | `REQ-EPS-FUN-002`; `UC-CH-005` |
| `UC-EPS-004` | SOTIF false-positive lane intervention on faded markings or split-mu | Perception confidence loss without E/E fault | `ADAS` confidence / ODD gate -> monotonic ramp-out -> `ASSIST` driver-only | Driver authority restored, yellow LKA fault / deactivation tell-tale | ISO 21448:2022; `REQ-EPS-SAF-002` |
| `UC-EPS-005` | Dual torque / angle sensor divergence or single-channel dropout | Sensor fault injection | `TORQ` plausibility and debounce -> degraded single-channel or fail-silent -> `ASSIST` fade | Assist fade-out <= 100 ms *(illustrative)*, red warning per UN R79 5.4.2.1.1 | `REQ-EPS-SAF-001`; `C0460` / `C0461` |
| `UC-EPS-006` | Inverter overcurrent, desat or thermal runaway | Phase short / high ambient | `MCTR` current plausibility -> hardware safing relay -> `ASSIST` fade | Independent hardware shutdown, latched DTC, no sudden angle jump | `REQ-EPS-SAF-003`; `C0470` / `C0472` |
| `UC-EPS-007` | Start-up warning bulb check, angle zero learn and end-stop learn | Ignition on / workshop `0x31` | `TORQ` static self-test -> `ADAS` UDS routing -> Dem / DCM | Lamp on until static check complete per UN R79 5.4.2.1.4 | `REQ-EPS-DIA-002`; `REQ-EPS-DIA-003` |
| `UC-EPS-008` | Cold crank, load dump, low-voltage and thermal derate | 6 V dip *(illustrative)* / hot soak | `MCTR` voltage/thermal limit -> `ASSIST` assist clamp -> warning | Assist reduction without immediate steering angle change per UN R79 5.3.2.1 | `REQ-EPS-ENV-001`; `REQ-EPS-ENV-002` |
| `UC-EPS-009` | Forged or replayed ADAS steering command | SecOC MAC / freshness failure | `ADAS` E2E + SecOC reject -> cancel ADAS path only -> security DTC | Driver assist unaffected; security event logged | `REQ-EPS-SEC-001`; `REQ-EPS-SEC-003` |
| `UC-EPS-010` | Authenticated OTA calibration update and rollback | Workshop / OTA orchestrator | `ADAS` SecureAccess `0x29` -> `0x2E` DID / signed image -> rollback on mismatch | Variant and calibration hash locked; fail-safe image retained | `REQ-EPS-SEC-002`; UN R156 |

---

## 3. Mandatory Requirement Types (8 Groups, 24 Rows)

All numeric thresholds not directly attributed to a cited standard are marked *(illustrative)* or *(assumption)* pending OEM HARA, FMEDA and HIL verification. Baseline trace IDs follow [D2 §6](../domains/02-chassis-braking-dynamics.md) and [master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md).

### 3.1 Functional Requirements

| ID | Requirement statement | Rationale / verification | ASIL / Priority | Trace | Source |
|---|---|---|---|---|---|
| `REQ-EPS-FUN-001` | `ECU-CH-EPS` shall generate speed-dependent assist torque from validated column torque, steering angle and vehicle speed, plus active return-to-centre and damping; on failure the change of average steering ratio shall stay within the driver effort limits of UN R79 6.2.6. | Driver effort and no abrupt angle change; HIL steer-step and parking manoeuvre test | ASIL D / P0 | `REQ-CH-FUN-003`; `ECU-CH-EPS` | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) 5.3.1.3, accessed 2026-12-26 |
| `REQ-EPS-FUN-002` | The ECU shall arbitrate LKA / ADAS lateral torque requests with driver torque, cap ADAS torque to <= 3.0 Nm *(illustrative)*, ramp out <= 200 ms *(illustrative)*, and cancel ADAS authority when driver override exceeds 3.5 Nm *(illustrative)* or ODD / confidence is lost. | Prevent conflicting lateral authority and SOTIF false-positive intervention; HIL arbitration and scenario test | ASIL D / P0 | `REQ-CH-FUN-004`; `UC-CH-005`; `ECU-AD-LKA` | ISO 21448:2022 ([iso.org](https://www.iso.org/standard/77490.html), accessed 2026-12-26); thresholds *(illustrative)* |
| `REQ-EPS-FUN-003` | The ECU shall implement end-stop soft limiting, active rack damping, and standstill-only zero-point and end-stop learn via UDS `0x31`. | Avoid mechanical shock and sensor offset drift; bench + workshop routine test | ASIL D / P1 | `REQ-CH-DIA-003`; `SWC-CH-EPS-TORQ` | *(assumption)* design derivation; UN R79 5.3.1.1 mechanical integrity context |

### 3.2 Performance / Timing Requirements

| ID | Requirement statement | Rationale / verification | ASIL / Priority | Trace | Source |
|---|---|---|---|---|---|
| `REQ-EPS-PERF-001` | Motor current loop shall run at 2 ms, assist control at 5 ms and ADAS arbitration at 10 ms *(illustrative)*; CPU load <= 70 % *(illustrative)* with 30 % spare for ASIL D safety mechanisms. | Deterministic hard real-time CP scheduling; WCET measurement and HIL timing trace | ASIL D / P0 | `REQ-CH-PERF-002`; `ECU-CH-EPS` | *(illustrative)* |
| `REQ-EPS-PERF-002` | FTTI for unintended steering assist shall be <= 20 ms *(illustrative)*; controlled assist fade-out shall complete <= 100 ms *(illustrative)* with no immediate steering angle change on power or transmission failure. | Fault-tolerant time interval from EPS HARA; UN R79 5.3.2.1; HIL fault injection | ASIL D / P0 | `REQ-CH-SAF-001`; `SWC-CH-EPS-ASSIST` | [IEEE SysCon 2013](https://doi.org/10.1109/syscon.2013.6549952), accessed 2026-12-26; [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) 5.3.2.1, accessed 2026-12-26; numeric values *(illustrative)* |
| `REQ-EPS-PERF-003` | Random hardware failure target for loss of steering assist shall be <= 10 FIT (10^-7/h) *(illustrative)* with SPFM >= 99 %, LFM >= 90 % and PMHF <= 10^-7/h *(illustrative)*. | FMEDA and hardware safety assessment against ASIL D benchmark | ASIL D / P0 | `REQ-CH-PERF-005`; `ECU-CH-EPS` | [NHTSA DOT HS 812 576](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf), accessed 2026-12-26 (ASIL D hazards, FSR method); FIT and metrics *(illustrative)* |

### 3.3 Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Requirement statement | Rationale / verification | ASIL / Priority | Trace | Source |
|---|---|---|---|---|---|
| `REQ-EPS-SAF-001` | **SG1:** Prevent unintended self-steering / unintended steering assist under all operating conditions. Implement dual independent torque and angle channels, cross-channel plausibility, and an independent hardware monitor with dual-inverted enable. | S3/E4/C3 -> ASIL D in public EPS and SbW HARA; FMEA, FTA, HIL sensor/actuator fault injection | ASIL D / P0 | `REQ-CH-SAF-002`; `SWC-CH-EPS-TORQ` | [IEEE SysCon 2013](https://doi.org/10.1109/syscon.2013.6549952), accessed 2026-12-26; [NHTSA DOT HS 812 576](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf) SG1, accessed 2026-12-26 |
| `REQ-EPS-SAF-002` | **SG2:** Provide correct assist within FTTI and preserve driver lateral control. Safe state = monotonic assist fade-out with mechanical column linkage retained; red warning for failures impairing steering and yellow for electrically detected defects, verified at start-up with lamp check. | UN R79 5.3.1.3, 5.4.1.1, 5.4.2.1.1–5.4.2.1.4; warning lamp and fade-out HIL test | ASIL D / P0 | `REQ-CH-SAF-003`; `SWC-CH-EPS-ADAS` | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26 |
| `REQ-EPS-SAF-003` | Enforce freedom from interference between ADAS arbitration and driver-assist paths; any `B(D)+B(D)` decomposition on the ADAS channel is conditional on independent supply, clock, sensor and communication paths plus a dependent-failure analysis. Full ASIL D applies if independence is not demonstrated. | ISO 26262-9 Table 1 and Clause 7 DFA; DFA report and common-cause fault injection | ASIL D / P0 | `REQ-CH-SAF-002`; `REQ-EPS-IF-002` | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26 |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Requirement statement | Rationale / verification | ASIL / Priority | Trace | Source |
|---|---|---|---|---|---|
| `REQ-EPS-SEC-001` | ADAS torque and MRM steering PDUs shall carry AUTOSAR SecOC MAC + freshness value in addition to E2E CRC / counter; failed authenticity shall cancel ADAS torque only and raise a security DTC. | Prevent forged or replayed lateral commands; replay / MAC corruption fault injection | ASIL D + SEC / P0 | `REQ-CH-SEC-002`; `SWC-CH-EPS-ADAS` | [AUTOSAR FO PRS SecOC](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), accessed 2026-12-26 |
| `REQ-EPS-SEC-002` | `0x31` angle learn, `0x2E` calibration writes and OTA activation shall require SecurityAccess `0x29` and authenticated image verification with rollback to the last known-good calibration. | UN R156 SUMS / ISO 24089; signed-update and rollback test | SEC / P0 | `REQ-CH-SEC-004`; `REQ-EPS-DIA-003` | [UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 |
| `REQ-EPS-SEC-003` | TARA shall cover key rotation, freshness-value resynchronisation and CAN FD bus flooding / bus-off denial of service; driver torque assist shall remain available during a security incident on the ADAS channel. | TARA report and bus-flooding HIL test; security event log | SEC / P0 | `REQ-CH-SEC-005`; `ECU-CH-EPS` | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Rationale / verification | ASIL / Priority | Trace | Source |
|---|---|---|---|---|---|
| `REQ-EPS-DIA-001` | The ECU shall support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x2A`, `0x2C`, `0x2E`, `0x29`, `0x31`, `0x3E` over CAN FD and workshop DoIP routing *(illustrative)*, exposing DIDs for dual torque, dual angle, motor temperature and supply voltage. | Service coverage test and DID read-back over DoIP | P1 | `REQ-CH-DIA-001`; `REQ-CH-DIA-003` | *(illustrative)* service set; ISO 14229-1 family referenced in [D2 §3.5](../domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-EPS-DIA-002` | Static and dynamic faults shall be stored with freeze-frame and displayed at start-up; warning lamps shall illuminate on energisation and extinguish only after the static self-test passes. | UN R79 5.4.2.1.4; ignition-cycle lamp and DTC persistence test | ASIL D / P0 | `REQ-EPS-SAF-002`; `C0460` | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) 5.4.2.1.4, accessed 2026-12-26 |
| `REQ-EPS-DIA-003` | RoutineControl `0x31` angle learn and end-stop learn shall interlock on standstill (0 km/h *(illustrative)*) and safing state; abort if speed > 0 or any ASIL D fault is active. | Prevent learn-induced unintended assist; routine abort test | ASIL D / P1 | `REQ-CH-DIA-003`; `SWC-CH-EPS-ADAS` | *(assumption)* interlock design; ISO 14229-1 RoutineControl context |

### 3.6 Configuration / Variant Requirements

| ID | Requirement statement | Rationale / verification | ASIL / Priority | Trace | Source |
|---|---|---|---|---|---|
| `REQ-EPS-VAR-001` | `VAR-CEV-001` shall select the base assist map, disable the direct ADAS safety channel and omit `SWC-CH-EPS-ADAS` active arbitration while retaining the ASIL D sensor and fade-out path. | Variant config and safety-case tailoring review | ASIL D / P0 | `REQ-CH-VAR-001`; `VAR-CEV-001` | [master catalogue §1](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), accessed 2026-12-26 |
| `REQ-EPS-VAR-002` | `VAR-PSUV-001` shall enable direct ASIL-D ADAS torque channel, SOTIF ODD / confidence supervision and `VDC`/`RWS` yaw coordination with SecOC and E2E. | ADS feature-gating and SOTIF scenario validation | ASIL D / P0 | `REQ-CH-VAR-002`; `VAR-PSUV-001` | [D2 §3.6](../domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-EPS-VAR-003` | `VAR-CVAN-001` shall select the commercial-vehicle rack-load assist map and revised thermal derate setpoints *(illustrative)*, selected by variant DID with CRC-protected calibration blob. | Variant hash check and thermal HIL | ASIL D / P1 | `REQ-CH-VAR-003`; `VAR-CVAN-001` | *(illustrative)* calibration values; [D2 §3.6](../domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Requirement statement | Rationale / verification | ASIL / Priority | Trace | Source |
|---|---|---|---|---|---|
| `REQ-EPS-IF-001` | CAN FD chassis PDU at 500 kbit/s arbitration / 2 Mbit/s data *(illustrative)* shall carry `CH_SteerAng` (deg), `EPS_AssistTrq` (Nm), `CH_VehSpd` (km/h) with E2E P05 *(illustrative)*, CRC, counter and timeout supervision; byte order and scaling fixed in ARXML / DBC. | E2E black-channel protection up to ASIL D; bus fault injection | ASIL D / P0 | `REQ-CH-IF-003`; `ECU-CH-EPS` | [AUTOSAR CP SWS E2ELibrary](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26; bitrates/profile *(illustrative)* |
| `REQ-EPS-IF-002` | Direct ADAS channel shall carry `CA_MRM_SteerReq` (deg) and `ADAS_TorqueReq` (Nm) with E2E P04 + SecOC *(illustrative)*, heartbeat period <= 20 ms and timeout 100 ms *(illustrative)* causing ADAS cancellation without removing driver assist. | Stale or forged command rejection; replay and loss-of-heartbeat test | ASIL D / P0 | `REQ-CH-IF-004`; `ECU-CH-CA` | [AUTOSAR CP SWS E2ETransformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), accessed 2026-12-26; period/timeout *(illustrative)* |
| `REQ-EPS-IF-003` | Sensor and actuator I/F: dual ratiometric torque channels A/B, dual resolver / Hall angle channels A/B *(illustrative)*, 3-phase UVW inverter with phase-current shunts and desat feedback, LIN to column controls, discrete red/yellow warning outputs. | Interface control document and pin-level HIL | ASIL D / P0 | `REQ-CH-IF-005`; `SWC-CH-EPS-TORQ` | *(assumption)* hardware interface selection |

### 3.8 Environmental / EMC / Thermal / Power Requirements

| ID | Requirement statement | Rationale / verification | ASIL / Priority | Trace | Source |
|---|---|---|---|---|---|
| `REQ-EPS-ENV-001` | The ECU shall meet UN R10 EMC and survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start while avoiding immediate steering angle change and warning the driver on low supply. | Supply dip / load-dump test; UN R79 5.3.2.1 and 5.4.1.4 | ASIL D / P0 | `REQ-CH-ENV-002`; `ECU-CH-EPS` | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) 5.3.2.1, 5.4.1.4, accessed 2026-12-26; 6 V *(illustrative)* |
| `REQ-EPS-ENV-002` | Thermal derate shall start at 105 C junction and trigger hardware safing at 150 C *(illustrative)*, prioritising steering safety over comfort features and never delaying the ASIL-D safety path. | Thermal soak and derate priority test | ASIL D / P0 | `REQ-CH-ENV-004`; `SWC-CH-EPS-MCTR` | *(illustrative)* setpoints |
| `REQ-EPS-ENV-003` | Envelope: -40 to +85 C ambient *(illustrative)*, peak phase current 80 A *(illustrative)*, quiescent <= 2 mA *(assumption)*, vibration and sealing per ISO 16750-3 *(assumption)*. | Environmental qualification and quiescent-current bench | P1 | `REQ-CH-ENV-001`; `ECU-CH-EPS` | *(illustrative)* / *(assumption)* |

---

## 4. V-Model Chain with Paired ATP / STP / ITP / UTP

The chain follows the level definitions of [Requirement Decomposition Standard §1](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), where `SWE.3` is module/detailed design and `SWE.4` is code-level design and implementation constructs (ASPICE 4.1 maps unit construction to SWE.3 and unit verification to SWE.4). Every development artifact is paired with one acceptance, system, integration or unit test artifact.

| Level | Development artifact ID | Statement | Paired test artifact ID | Test level | Verification method |
|---|---|---|---|---|---|
| `DOM` | `DOM-CH-EPS-001` | Steering assist and ADAS lateral torque remain on deterministic safety-island electronics with mechanical fallback | `ATP-CH-EPS-001` | Acceptance | Vehicle track steering-effort and warning demonstration per UN R79 |
| `SYS.1` | `SYS1-CH-EPS-001` | Safety Goal SG1 prevent unintended self-steering (ASIL D); SG2 provide correct assist within FTTI | `ATP-CH-EPS-002` | Acceptance | Vehicle-level HARA closure, S3/E4/C3 scenario replay |
| `SYS.1` | `SYS1-CH-EPS-002` | UN R79 driver warning, no immediate angle change on power loss, start-up lamp verification | `STP-CH-EPS-001` | System | Ignition lamp check, power-cut steering-angle transient capture |
| `SYS.2` | `SYS2-CH-EPS-001` | TSR: dual torque/angle channels, FTTI <= 20 ms *(illustrative)*, fade-out <= 100 ms *(illustrative)*, direct ADAS gate | `STP-CH-EPS-002` | System | HIL sensor divergence, ADAS timeout and replay fault injection |
| `SYS.2` | `SYS2-CH-EPS-002` | Allocation to CAN FD, direct ADAS channel, SecOC/E2E, supply monitor, cluster tell-tales | `STP-CH-EPS-003` | System | Network simulation, E2E/SecOC fault injection, FFI analysis |
| `HWE.1` | `HWE1-CH-EPS-001` | Dual-core lockstep MCU with independent clock, hardware safety monitor and HSM | `ITP-CH-EPS-001` | Integration | Hardware fault injection on lockstep, clock and monitor pins |
| `HWE.2` | `HWE2-CH-EPS-001` | Dual sensor front-end, 3-phase inverter, current shunts, desat and dual-inverted safing relay | `ITP-CH-EPS-002` | Integration | Phase-current imbalance, desat and relay-stuck bench test |
| `HWE.3` | `HWE3-CH-EPS-001` | Hardware integration, FMEDA, dependent-failure and power/thermal assessment | `ITP-CH-EPS-003` | Integration | FMEDA / DFA review, supply dip and thermal soak |
| `SWE.1` | `SWE1-CH-EPS-001` | SSR: plausibility, debounce, fade-out, E2E/SecOC handling, Dem reporting, safe state | `ITP-CH-EPS-004` | Integration | SWC-to-BSW integration E2E / SecOC / Dem fault test |
| `SWE.2` | `SWE2-CH-EPS-001` | Four-SWC partition, RTE ports, runnable scheduling and ASIL partitioning | `ITP-CH-EPS-005` | Integration | RTE trace, WCET / CPU load and partition interference test |
| `SWE.3` | `SWE3-CH-EPS-001` | Module design: state machines, calibration tables, return codes, dual-inverted enable | `UTP-CH-EPS-001` | Unit | Module-level state transition and boundary-value tests |
| `SWE.4` | `SWE4-CH-EPS-001` | MISRA C:2025 / CERT C patterns, static buffers, CRC/counter guards, Dem calls | `UTP-CH-EPS-002` | Unit | Static analysis, unit fault injection, MC/DC on safety guards |

```mermaid
flowchart LR
  DOM["DOM-CH-EPS-001"] --> SYS1["SYS1-CH-EPS-001 SG1 SG2 ASIL D"]
  SYS1 --> SYS2["SYS2-CH-EPS-001 TSR FTTI and fade out"]
  SYS2 --> HWE["HWE1 HWE2 HWE3 safety hardware"]
  SYS2 --> SWE1["SWE1-CH-EPS-001 SSR"]
  HWE --> SWE2["SWE2-CH-EPS-001 SWC partition RTE"]
  SWE1 --> SWE2
  SWE2 --> SWE3["SWE3-CH-EPS-001 module design"]
  SWE3 --> SWE4["SWE4-CH-EPS-001 code level design"]
  DOM -.-> ATP1["ATP-CH-EPS-001 vehicle acceptance"]
  SYS1 -.-> ATP2["ATP-CH-EPS-002 HARA acceptance"]
  SYS2 -.-> STP["STP-CH-EPS-001 to 003 system HIL"]
  HWE -.-> ITPH["ITP-CH-EPS-001 to 003 hardware bench"]
  SWE1 -.-> ITPI["ITP-CH-EPS-004 BSW integration"]
  SWE2 -.-> ITPI
  SWE3 -.-> UTP["UTP-CH-EPS-001 module unit test"]
  SWE4 -.-> UTP2["UTP-CH-EPS-002 static analysis and unit test"]
  ATP1 --> CLOSE["Bidirectional trace closure"]
  ATP2 --> CLOSE
  STP --> CLOSE
  ITPH --> CLOSE
  ITPI --> CLOSE
  UTP --> CLOSE
  UTP2 --> CLOSE
```

### 4.1 Paired test plan matrix and status gates

| Test artifact | Level | Test object | Pass criterion | Trace | Status |
|---|---|---|---|---|---|
| `ATP-CH-EPS-001` | Acceptance | Vehicle steering effort, warning lamp and mechanical fallback | UN R79 5.3.1.3 / 5.4.2.1 satisfied on track | `DOM-CH-EPS-001`, `REQ-EPS-FUN-001` | `**Status**: Approved` *(planned gate)* |
| `ATP-CH-EPS-002` | Acceptance | SG1 / SG2 hazard scenarios | No unintended self-steering; assist within FTTI | `SYS1-CH-EPS-001`, `REQ-EPS-SAF-001` | `**Status**: Approved` *(planned gate)* |
| `STP-CH-EPS-001` | System | Power loss, lamp check, angle transient | No immediate steering angle change; red lamp within UN R79 5.4.2.1.4 | `SYS1-CH-EPS-002`, `REQ-EPS-DIA-002` | `**Status**: Approved` *(planned gate)* |
| `STP-CH-EPS-002` | System | Sensor divergence, ADAS timeout, SOTIF false positive | Fade-out <= 100 ms *(illustrative)*, ADAS cancelled, driver assist retained | `SYS2-CH-EPS-001`, `REQ-EPS-PERF-002` | `**Status**: Approved` *(planned gate)* |
| `STP-CH-EPS-003` | System | E2E / SecOC / bus flooding | Forged and replayed PDUs rejected; driver channel available | `SYS2-CH-EPS-002`, `REQ-EPS-SEC-001` | `**Status**: Approved` *(planned gate)* |
| `ITP-CH-EPS-001` .. `003` | Integration | Lockstep MCU, inverter, FMEDA / DFA | SPFM / LFM / PMHF targets *(illustrative)* and DFA closure | `HWE1..3-CH-EPS-001` | `**Status**: Approved` *(planned gate)* |
| `ITP-CH-EPS-004` .. `005` | Integration | RTE, E2E Transformer, SecOC, Dem, DCM | Correct E2E / SecOC returns consumed by SWCs; WCET budget met | `SWE1..2-CH-EPS-001` | `**Status**: Approved` *(planned gate)* |
| `UTP-CH-EPS-001` .. `002` | Unit | SWC modules and MISRA C guards | 100 % branch / MC/DC on safety guards *(illustrative target)*; zero high-severity static findings | `SWE3..4-CH-EPS-001` | `**Status**: Approved` *(planned gate)* |

---

## 5. Software Architecture Overview

`ECU-CH-EPS` uses AUTOSAR CP R24-11 with hard real-time OS tasks, RTE/VFB communication, the E2E Transformer and E2E Library for safety-related I-signals, and SecOC at the PduR boundary for authenticated PDUs ([AUTOSAR CP SWS E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), accessed 2026-12-26; [AUTOSAR CP SWS RTE](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf), accessed 2026-12-26). The receiver SWC must evaluate E2E transformer return codes, otherwise corrupted data could be consumed.

```mermaid
flowchart TD
  CAN["CAN FD and direct ADAS channel"] --> IF["CanIf CanTp PduR"]
  IF --> SEC["SecOC MAC and freshness check"]
  SEC --> COM["AUTOSAR COM and E2E Transformer"]
  COM --> RTE["RTE VFB and OS scheduler"]
  RTE --> TORQ["SWC-CH-EPS-TORQ 5 ms ASIL D"]
  RTE --> ASSIST["SWC-CH-EPS-ASSIST 5 ms ASIL D"]
  RTE --> ADAS["SWC-CH-EPS-ADAS 10 ms ASIL D"]
  TORQ -->|"EPS_TorqValid EPS_AngValid"| ASSIST
  ADAS -->|"EPS_ADAS_TorqueReq CancelReason"| ASSIST
  ASSIST -->|"EPS_AssistTrqReq dual inverted enable"| MCTR["SWC-CH-EPS-MCTR 2 ms ASIL D"]
  MCTR -->|"EPS_AssistLimit thermal derate"| ASSIST
  MCTR --> DRV["Gate driver PWM and safing relay"]
  TORQ --> DEM["Dem and DCM UDS"]
  ASSIST --> DEM
  MCTR --> DEM
  ADAS --> DEM
  ADAS -->|"0x22 0x29 0x31 0x2E"| DCM["DCM UDS over CAN FD and DoIP"]
  DEM --> Warn["Cluster red and yellow telltale"]
```

| SWC | Core / task *(illustrative)* | Cycle *(illustrative)* | Key outputs | ASIL *(illustrative pending OEM HARA)* |
|---|---|---|---|---|
| `SWC-CH-EPS-TORQ` | Core0 lockstep / 5 ms Task_5ms | 5 ms | `EPS_TorqValid`, `EPS_AngValid`, `EPS_SensorHealth` | ASIL D |
| `SWC-CH-EPS-ASSIST` | Core0 lockstep / 5 ms Task_5ms | 5 ms | `EPS_AssistTrqReq`, `EPS_AssistEnable` dual-inverted | ASIL D |
| `SWC-CH-EPS-MCTR` | Core1 lockstep / 2 ms Task_2ms | 2 ms | `EPS_PWM_Duty_UVW`, `EPS_SafingRelayCmd`, `EPS_AssistLimit` | ASIL D |
| `SWC-CH-EPS-ADAS` | Core1 / 10 ms Task_10ms | 10 ms | `EPS_ADAS_TorqueReq`, `EPS_ADAS_Active`, `EPS_WarnReq` | ASIL D *(conditional decomposition)* |

---

## 6. Per-SWC Design (>= 3 SWCs)

### 6.1 `SWC-CH-EPS-TORQ` — Angle / Torque Sensor Plausibility & Redundancy

**Inputs / outputs and scheduling:** `EPS_Torq_A`, `EPS_Torq_B` (Nm), `EPS_Ang_A`, `EPS_Ang_B` (deg), `EPS_VehSpd` (km/h), `EPS_IgnSw` (bool) from RTE; outputs `EPS_TorqValid` (Nm), `EPS_AngValid` (deg), `EPS_SensorHealth` (enum: `DUAL_OK`, `SINGLE_CH`, `FAIL`), Dem events `C0460`, `C0461`, `C0462`. Runnable `RE_TorqPlaus` at 5 ms *(illustrative)* on Core0 lockstep, WCET <= 400 us *(illustrative)*.

**Calibration ledger *(illustrative)*:** `TORQ_DIV_TOL_NM` = 0.8 Nm, `ANG_DIV_TOL_DEG` = 6 deg, `DIV_DEBOUNCE_MS` = 20 ms, `ZERO_OFFSET_MAX_NM` = 0.3 Nm, `ANG_RANGE_DEG` = +-750 deg. All values require OEM sensor-characterisation sign-off.

```mermaid
flowchart LR
  TA["Torque sensor channel A"] --> ADA["Dual ADC and ratiometric check"]
  TB["Torque sensor channel B"] --> ADA
  AA["Angle sensor channel A"] --> ADA
  AB["Angle sensor channel B"] --> ADA
  ADA --> RNG["Range and sign plausibility"]
  RNG --> DIV["A B divergence test"]
  DIV --> DEB["Debounce counter"]
  DEB --> SEL["Channel selection and monotonic limit"]
  SEL --> OUT["EPS_TorqValid EPS_AngValid EPS_SensorHealth"]
  DIV -->|"Hard fault"| FAIL["Fail silent and Dem event"]
  DEB -->|"Single channel"| DEG["Degraded single channel"]
  DEG --> OUT
  FAIL --> OUT
  OUT --> DEM["Dem and fade request to ASSIST"]
```

```mermaid
flowchart TD
  START["RE_TorqPlaus 5 ms"] --> ADC_OK["ADC and reference voltage OK"]
  ADC_OK -->|"No"| F_SENS["Sensor health FAIL"]
  ADC_OK -->|"Yes"| RANGE["Torque A B and angle A B in range"]
  RANGE -->|"No"| F_SENS
  RANGE -->|"Yes"| DIV_CHK["Absolute torque diff <= TORQ_DIV_TOL_NM and angle diff <= ANG_DIV_TOL_DEG"]
  DIV_CHK -->|"Both OK"| DUAL["DUAL_OK averaged value"]
  DIV_CHK -->|"One channel out of range"| SINGLE["SINGLE_CH after DIV_DEBOUNCE_MS"]
  DIV_CHK -->|"Both channels divergent"| DB["Increment debounce counter"]
  DB -->|"Counter >= threshold"| F_SENS
  DB -->|"Counter below threshold"| DUAL
  SINGLE --> CHK2["Second channel still plausible"]
  CHK2 -->|"No"| F_SENS
  CHK2 -->|"Yes"| SINGLE_OUT["Degraded output and yellow warning"]
```

```mermaid
sequenceDiagram
  participant SA as Sensor_A_B
  participant ADC as ADC_HAL
  participant TORQ as SWC-CH-EPS-TORQ
  participant RTE as RTE
  participant ASSIST as SWC-CH-EPS-ASSIST
  participant DEM as Dem
  SA->>ADC: Ratiometric torque and angle samples
  ADC->>TORQ: EPS_Torq_A EPS_Torq_B EPS_Ang_A EPS_Ang_B
  TORQ->>TORQ: Range sign divergence and debounce check
  TORQ->>RTE: Write EPS_TorqValid EPS_SensorHealth
  RTE->>ASSIST: Deliver validated torque and angle
  Note over TORQ,DEM: Fault injection channel B stuck high illustrative
  ADC->>TORQ: Divergent channel B sample
  TORQ->>DEM: Dem_ReportErrorStatus C0460
  TORQ->>RTE: Write EPS_SensorHealth SINGLE_CH
  RTE->>ASSIST: Deliver degraded or fail silent request
  ASSIST-->>DEM: Fade out request and red warning
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> LEARN_ZERO : ignition_on
  LEARN_ZERO --> DUAL_OK : zero_offset_valid
  LEARN_ZERO --> SENSOR_FAIL : offset_out_of_range
  DUAL_OK --> SINGLE_CH : one_channel_divergent
  DUAL_OK --> DUAL_OK : channels_agree
  SINGLE_CH --> DUAL_OK : divergence_cleared
  SINGLE_CH --> SENSOR_FAIL : debounce_elapsed
  SENSOR_FAIL --> DUAL_OK : fault_healed_and_standstill
  SENSOR_FAIL --> FADE_REQUEST : assist_fade_required
  FADE_REQUEST --> [*] : ignition_off
```

**Failure modes and DTC / UDS:** torque A/B divergence (`C0460` *(illustrative; baseline code)*), angle A/B divergence (`C0461` *(illustrative)*), zero-point learn not performed or offset out of range (`C0462` *(illustrative)*), loss of vehicle speed (`U0100` *(illustrative)*). UDS `0x19` reads freeze-frame, `0x22` reads DID `0xF101`–`0xF104` *(illustrative)* for raw/validated torque and angle, `0x31` executes zero learn only at standstill.

---

### 6.2 `SWC-CH-EPS-ASSIST` — Steering-Assist Torque Control

**Inputs / outputs and scheduling:** `EPS_TorqValid` (Nm), `EPS_AngValid` (deg), `EPS_VehSpd` (km/h), `EPS_ADAS_TorqueReq` (Nm), `EPS_ADAS_Active` (bool), `EPS_AssistLimit` (Nm) from `MCTR`, `EPS_SensorHealth` from `TORQ`. Outputs `EPS_AssistTrqReq` (Nm), `EPS_ReturnTrqReq` (Nm), `EPS_AssistEnable_Magic` (`0xA55A`) and `EPS_AssistEnable_Inverse` (`0x5AA5`) dual-inverted enable, `EPS_AssistFadeSts`. Runnable `RE_AssistCtrl` at 5 ms *(illustrative)* on Core0 lockstep, WCET <= 600 us *(illustrative)*.

**Calibration ledger *(illustrative)*:** speed-breakpoint assist gain map (0–120 km/h), return-to-centre gain 0.8–2.5 Nm/deg, damping coefficient vs speed, `FADE_RAMP_MS` = 200 ms, `OVERRIDE_TORQ_NM` = 3.5 Nm, `ADAS_ASSIST_CAP_NM` = 3.0 Nm. Map interpolation uses static const tables with bounded indices.

```mermaid
flowchart LR
  TV["EPS_TorqValid"] --> GATE["Assist enable gate and sensor health"]
  SPD["EPS_VehSpd"] --> MAP["Speed dependent assist map"]
  ANG["EPS_AngValid"] --> RTC["Active return to centre and damping"]
  GATE --> MAP
  ADAS["EPS_ADAS_TorqueReq"] --> ARB["Driver ADAS torque arbitration"]
  MAP --> ARB
  ARB --> RTC
  RTC --> LIM["Assist limit clamp from MCTR"]
  LIM --> FADE["Monotonic fade out branch"]
  FADE --> DEN["Dual inverted enable magic and inverse"]
  DEN --> OUT["EPS_AssistTrqReq to MCTR"]
  GATE -->|"Sensor fail"| FADE
  ARB -->|"Driver override"| FADE
```

```mermaid
flowchart TD
  ENTRY["RE_AssistCtrl 5 ms"] --> HLT["Sensor health DUAL_OK or SINGLE_CH"]
  HLT -->|"FAIL"| FADE["Fade target to zero Nm"]
  HLT -->|"OK"| ADAS_ON["EPS_ADAS_Active true"]
  ADAS_ON -->|"Yes"| OVR["Driver torque above OVERRIDE_TORQ_NM"]
  OVR -->|"Yes"| CANCEL["Cancel ADAS request and fade ADAS torque"]
  OVR -->|"No"| ADD["Add bounded ADAS torque to assist map"]
  ADAS_ON -->|"No"| BASE["Compute driver assist map"]
  CANCEL --> BASE
  ADD --> RTC["Return to centre and damping"]
  BASE --> RTC
  RTC --> CLAMP["Clamp to EPS_AssistLimit"]
  CLAMP --> RATE["Rate limit and fade ramp"]
  RATE --> CHECK["Dual inverted enable consistency"]
  CHECK -->|"Consistent"| SEND["Write EPS_AssistTrqReq and enable"]
  CHECK -->|"Inconsistent"| FADE
  FADE --> SEND
```

```mermaid
sequenceDiagram
  participant RTE as RTE
  participant TORQ as SWC-CH-EPS-TORQ
  participant ASSIST as SWC-CH-EPS-ASSIST
  participant ADAS as SWC-CH-EPS-ADAS
  participant MCTR as SWC-CH-EPS-MCTR
  participant DEM as Dem
  RTE->>TORQ: Deliver raw dual torque and angle
  TORQ->>ASSIST: EPS_TorqValid and EPS_SensorHealth
  MCTR->>ASSIST: EPS_AssistLimit thermal and current bound
  ADAS->>ASSIST: EPS_ADAS_TorqueReq bounded request
  ASSIST->>ASSIST: Arbitrate map return damping and clamp
  ASSIST->>MCTR: EPS_AssistTrqReq plus dual inverted enable
  Note over TORQ,DEM: Fault injection sensor divergence for 30 ms illustrative
  TORQ->>ASSIST: EPS_SensorHealth FAIL
  ASSIST->>MCTR: Monotonic fade target to zero over FADE_RAMP_MS
  ASSIST->>DEM: Dem_ReportErrorStatus C0460 and red warning
  MCTR-->>RTE: Safing relay state and assist faded status
```

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> INIT : ignition_on
  INIT --> ASSIST_ACTIVE : self_test_ok
  INIT --> MECHANICAL_ONLY : self_test_failed
  ASSIST_ACTIVE --> ADAS_SHARED : adas_authorized
  ADAS_SHARED --> ASSIST_ACTIVE : adas_cancelled
  ADAS_SHARED --> DRIVER_OVERRIDE : driver_torque_exceeds_threshold
  DRIVER_OVERRIDE --> ASSIST_ACTIVE : override_released
  ASSIST_ACTIVE --> FADE_OUT : sensor_or_inverter_fault
  ADAS_SHARED --> FADE_OUT : sensor_or_inverter_fault
  FADE_OUT --> MECHANICAL_ONLY : assist_current_below_threshold
  MECHANICAL_ONLY --> SERVICE : diagnostic_session
  SERVICE --> INIT : key_cycle
  MECHANICAL_ONLY --> [*] : ignition_off
```

**Failure modes and DTC / UDS:** assist torque outside calibrated envelope (`C0465` *(illustrative)*), fade-out or dual-inverted enable mismatch (`C0466` *(illustrative)*), ADAS torque timeout (`U0121` *(baseline D2 code)*), return-to-centre oscillation *(illustrative)*. UDS `0x22` reads assist state and applied torque; `0x14` clears non-latched history; `0x31` verifies fade ramp on standstill bench.

---

### 6.3 `SWC-CH-EPS-MCTR` — Motor Current, Inverter & Thermal Protection

**Inputs / outputs and scheduling:** `EPS_AssistTrqReq` (Nm), dual-inverted enable from `ASSIST`, `EPS_MtrCur_U/V/W` (A), `EPS_DcLinkV` (V), `EPS_MtrTemp` (C), `EPS_InverterTemp` (C), `EPS_SafingSts` (bool). Outputs `EPS_PWM_Duty_UVW` (%), `EPS_SafingRelayCmd` dual-inverted, `EPS_AssistLimit` (Nm), `EPS_ThermalDerate` (enum). Runnable `RE_MotorCtrl` at 2 ms *(illustrative)* on Core1 lockstep, WCET <= 350 us *(illustrative)*; hardware desat and overcurrent trip runs asynchronously outside software.

**Calibration ledger *(illustrative)*:** peak phase current 80 A, continuous current derate start 105 C junction, hardware safing trip 150 C, current PI gains, shunt offset trim, low-voltage assist clamp below 9 V.

```mermaid
flowchart LR
  TRQ["EPS_AssistTrqReq"] --> T2I["Torque to current command"]
  CUR["Phase current shunts U V W"] --> PL["Phase current plausibility and sum error"]
  T2I --> PI["Field oriented current PI and SVM"]
  PL --> PI
  PI --> CHK["Overcurrent desat and DC link check"]
  VTH["Voltage and temperature sensors"] --> TH["Thermal and voltage derate"]
  TH --> LIM["Assist limit feedback to ASSIST"]
  CHK -->|"OK"| PWM["PWM gate enable"]
  CHK -->|"Fault"| TRIP["Independent hardware safing relay open"]
  TRIP --> SAFE["Zero torque and mechanical linkage"]
  PWM --> MTR["Three phase assist motor"]
```

```mermaid
flowchart TD
  START["RE_MotorCtrl 2 ms"] --> EN["Dual inverted enable valid"]
  EN -->|"No"| TRIP["Open safing relay and zero PWM"]
  EN -->|"Yes"| SUM["Phase current sum near zero and shunts plausible"]
  SUM -->|"No"| TRIP
  SUM -->|"Yes"| DESAT["Desat flag clear and DC link in range"]
  DESAT -->|"No"| TRIP
  DESAT -->|"Yes"| TEMP["Junction temp below derate start"]
  TEMP -->|"No"| DER["Compute thermal derate and reduced assist limit"]
  TEMP -->|"Yes"| NOM["Nominal torque to current PI"]
  DER --> CLAMP["Clamp torque request to reduced limit"]
  NOM --> CLAMP
  CLAMP --> RATE["Slew rate limit PWM duty"]
  RATE --> OUT["Write PWM duty and feedback limit"]
  TRIP --> DEM["Report C0470 C0471 or C0472 and red warning"]
```

```mermaid
sequenceDiagram
  participant ASSIST as SWC-CH-EPS-ASSIST
  participant MCTR as SWC-CH-EPS-MCTR
  participant HW as Gate driver and hardware monitor
  participant MOT as Assist motor
  participant DEM as Dem
  ASSIST->>MCTR: EPS_AssistTrqReq and dual inverted enable
  MCTR->>MCTR: Torque to current PI and shunt plausibility
  MCTR->>HW: PWM duty UVW
  HW->>MOT: Three phase drive current
  HW-->>MCTR: Phase current shunts and desat status
  Note over HW,DEM: Fault injection phase U shunt short and desat
  HW->>HW: Analog overcurrent comparator trips independently
  HW->>MCTR: Desat flag and safing relay open
  MCTR->>DEM: Dem_ReportErrorStatus C0470
  MCTR-->>ASSIST: Assist limit zero and fade acknowledged
  ASSIST-->>DEM: Red telltale request
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> PWM_IDLE : shunt_offset_valid
  INIT --> LATCHED_FAULT : hardware_trip
  PWM_IDLE --> PWM_ACTIVE : enable_valid
  PWM_ACTIVE --> CURRENT_LIMIT : phase_current_near_limit
  CURRENT_LIMIT --> PWM_ACTIVE : demand_reduced
  PWM_ACTIVE --> THERMAL_DERATE : junction_above_derate_start
  THERMAL_DERATE --> PWM_ACTIVE : temperature_recovered
  PWM_ACTIVE --> SAFING_OPEN : desat_or_enable_mismatch
  CURRENT_LIMIT --> SAFING_OPEN : overcurrent_persistent
  THERMAL_DERATE --> SAFING_OPEN : junction_above_trip
  SAFING_OPEN --> LATCHED_FAULT : fault_confirmed
  LATCHED_FAULT --> INIT : key_cycle_after_clear
```

**Failure modes and DTC / UDS:** phase current imbalance or shunt fault (`C0470` *(illustrative)*), inverter over-temperature (`C0471` *(illustrative)*), safing relay stuck or dual-inverted enable mismatch (`C0472` *(illustrative)*), DC-link undervoltage (`C0473` *(illustrative)*). UDS `0x22` reads DID `0xF201`–`0xF204` *(illustrative)* (phase currents, junction temperature, DC-link voltage); `0x19` freeze-frame captures torque demand and temperatures at trip.

---

### 6.4 `SWC-CH-EPS-ADAS` — LKA / ADAS Torque Arbitration, E2E / SecOC & Diagnostics

**Inputs / outputs and scheduling:** `CA_MRM_SteerReq` (deg), `ADAS_TorqueReq` (Nm), `ADAS_ODD_Valid`, `ADAS_Confidence`, E2E CRC / counter and SecOC MAC / freshness metadata, UDS request from DCM. Outputs `EPS_ADAS_TorqueReq` (Nm), `EPS_ADAS_Active`, `EPS_ADAS_CancelReason`, `EPS_WarnReq`, Dem / SecOC security events. Runnable `RE_AdasArbitrate` at 10 ms *(illustrative)* on Core1, WCET <= 500 us *(illustrative)*; BSW SecOC main functions run at configured periods ([AUTOSAR CP SWS SecOC](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26).

**Calibration ledger *(illustrative)*:** `ADAS_TORQUE_CAP_NM` = 3.0 Nm, `ADAS_RAMP_NM_PER_S` = 5.0, `HEARTBEAT_MS` = 20 ms, `TIMEOUT_MS` = 100 ms, `DRIVER_OVERRIDE_NM` = 3.5 Nm, `CONFIDENCE_MIN` = 0.70 *(illustrative)*. SOTIF triggering conditions (faded lane markings, split-mu, glare, driver hands-off misuse) are documented per ISO 21448:2022 ([iso.org](https://www.iso.org/standard/77490.html), accessed 2026-12-26).

```mermaid
flowchart LR
  PDU["Direct ADAS safety channel PDU"] --> E2E["E2E Transformer check CRC counter"]
  E2E --> SEC["SecOC MAC and freshness verification"]
  SEC --> ODD["ODD validity and SOTIF confidence gate"]
  ODD --> RAMP["Torque cap and monotonic ramp"]
  RAMP --> OVR["Driver override and hands on gate"]
  OVR --> OUT["EPS_ADAS_TorqueReq to ASSIST"]
  OVR -->|"Cancel"| CN["Cancel reason and yellow warning"]
  E2E -->|"Invalid"| CN
  SEC -->|"MAC or replay fail"| SEV["Security event and DTC"]
  SEV --> CN
  UDS["DCM UDS 0x22 0x29 0x31 0x2E"] --> DIAG["Standstill safing interlock and routine handler"]
  DIAG --> DEM["Dem and calibration hash check"]
  CN --> DEM
```

```mermaid
flowchart TD
  RX["RE_AdasArbitrate 10 ms"] --> E_OK["E2E CRC and counter valid"]
  E_OK -->|"No"| CANCEL["Cancel ADAS torque and report E2E DTC"]
  E_OK -->|"Yes"| S_OK["SecOC MAC and freshness valid"]
  S_OK -->|"No"| SEC_FAIL["Cancel ADAS torque and report security DTC"]
  S_OK -->|"Yes"| HB["Heartbeat within TIMEOUT_MS"]
  HB -->|"No"| CANCEL
  HB -->|"Yes"| ODD["ADAS_ODD_Valid and confidence above CONFIDENCE_MIN"]
  ODD -->|"No"| SOTIF["SOTIF cancellation and driver handover warning"]
  ODD -->|"Yes"| OVR["Driver torque below DRIVER_OVERRIDE_NM"]
  OVR -->|"No"| SOTIF
  OVR -->|"Yes"| CAP["Clamp to ADAS_TORQUE_CAP_NM and ramp at ADAS_RAMP_NM_PER_S"]
  CAP --> SEND["Write EPS_ADAS_TorqueReq and EPS_ADAS_Active"]
  CANCEL --> SEND
  SEC_FAIL --> SEND
  SOTIF --> SEND
```

```mermaid
sequenceDiagram
  participant HPC as ECU-AD-LKA ECU-CH-CA
  participant GW as Gateway and PduR
  participant ADAS as SWC-CH-EPS-ADAS
  participant ASSIST as SWC-CH-EPS-ASSIST
  participant DEM as Dem and DCM
  participant DRV as Driver and cluster
  HPC->>GW: ADAS_TorqueReq with E2E and SecOC MAC
  GW->>ADAS: Secured I PDU on direct channel
  ADAS->>ADAS: E2E check then SecOC freshness and MAC verify
  ADAS->>ADAS: ODD confidence and driver override gates
  ADAS->>ASSIST: Bounded EPS_ADAS_TorqueReq
  ASSIST-->>DRV: Shared assist torque
  Note over HPC,DEM: Fault injection replay of valid MAC with stale freshness
  GW->>ADAS: Replayed Secured I PDU
  ADAS->>DEM: Report security DTC and log event
  ADAS->>ASSIST: Cancel ADAS torque with monotonic ramp out
  ASSIST-->>DRV: Driver only assist and yellow warning
  DRV->>DEM: UDS 0x19 reads security event freeze frame
```

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> E2E_VERIFY : adas_pdu_received
  E2E_VERIFY --> COMM_TIMEOUT : e2e_invalid
  E2E_VERIFY --> SEC_VERIFY : e2e_valid
  SEC_VERIFY --> LATCHED_SECURITY : mac_or_freshness_fail
  SEC_VERIFY --> ADAS_ARMED : authentication_ok
  ADAS_ARMED --> ADAS_ACTIVE : odd_valid_and_driver_supervising
  ADAS_ACTIVE --> OVERRIDE_CANCEL : driver_torque_exceeds_threshold
  ADAS_ACTIVE --> SOTIF_CANCEL : confidence_below_threshold
  ADAS_ACTIVE --> COMM_TIMEOUT : heartbeat_timeout
  OVERRIDE_CANCEL --> ADAS_ARMED : override_cleared_and_odd_valid
  SOTIF_CANCEL --> IDLE : odd_restored
  COMM_TIMEOUT --> IDLE : communication_recovered
  LATCHED_SECURITY --> IDLE : key_cycle_after_diagnostic_clear
```

**Failure modes and DTC / UDS:** E2E CRC / counter / timeout error (`U0121` *(baseline D2 code)*, `C0480` *(illustrative)*), SecOC MAC or freshness failure (`C0481` *(illustrative)*), SOTIF ODD / confidence loss (informational event, not an E/E DTC *(assumption)*), unauthorised `0x2E` / `0x31` access attempt (`0x29` negative response `0x33` SecurityAccessDenied). UDS `0x2A` reads periodic ADAS cancel reason, `0x2C` configures frozen DID buffer *(illustrative)*.

---

## 7. Integrated ECU Mode Management, DTC / UDS Catalogue and Timing View

```mermaid
stateDiagram-v2
  [*] --> POWER_ON
  POWER_ON --> LAMP_CHECK : ignition_on
  LAMP_CHECK --> SELF_TEST : lamps_energised
  SELF_TEST --> NORMAL_ASSIST : static_checks_passed
  SELF_TEST --> MECHANICAL_ONLY : static_check_failed
  NORMAL_ASSIST --> ADAS_SHARED : pdu_authenticated_and_odd_valid
  ADAS_SHARED --> NORMAL_ASSIST : adas_cancelled
  NORMAL_ASSIST --> DEGRADED : single_channel_or_thermal_derate
  DEGRADED --> NORMAL_ASSIST : fault_healed
  DEGRADED --> ASSIST_FADE : fault_confirmed
  ADAS_SHARED --> ASSIST_FADE : safety_monitor_trip
  NORMAL_ASSIST --> ASSIST_FADE : safety_monitor_trip
  ASSIST_FADE --> MECHANICAL_ONLY : fade_complete
  MECHANICAL_ONLY --> SERVICE : diagnostic_session
  SERVICE --> SELF_TEST : key_cycle
  MECHANICAL_ONLY --> [*] : ignition_off
```

```mermaid
sequenceDiagram
  participant BAT as 12 V supply and eFuse
  participant MCU as Lockstep MCU and safety monitor
  participant TORQ as SWC-CH-EPS-TORQ
  participant ASSIST as SWC-CH-EPS-ASSIST
  participant MCTR as SWC-CH-EPS-MCTR
  participant LAMP as Cluster red and yellow telltale
  BAT->>MCU: Ignition on power rail stable
  MCU->>LAMP: Red and yellow lamp on start up bulb check
  MCU->>TORQ: Run static sensor and ADC plausibility check
  TORQ-->>MCU: Static checks passed
  MCU->>LAMP: Lamps off after static verification
  Note over BAT,MCTR: Illustrative 10 ms cycle budget 2 ms MCTR 5 ms TORQ ASSIST 10 ms ADAS
  BAT->>MCU: Cold crank dip to 6 V illustrative
  MCU->>MCTR: Supply below low voltage clamp threshold
  MCTR-->>ASSIST: Reduced EPS_AssistLimit
  ASSIST-->>LAMP: Yellow derate warning
  Note over MCU,LAMP: UN R79 5.3.2.1 no immediate steering angle change
```

| DTC *(illustrative unless noted)* | Owner SWC | Failure mode | Detection / debounce *(illustrative)* | Safe reaction | UDS services |
|---|---|---|---|---|---|
| `C0460` *(baseline D2 code)* | `TORQ` | Torque channel A/B divergence or ADC out of range | 20 ms debounce *(illustrative)* | Single-channel degraded or fail-silent + fade | `0x19`, `0x22`, `0x14` |
| `C0461` | `TORQ` | Angle channel A/B divergence | 20 ms debounce *(illustrative)* | Angle default, ADAS cancel + fade | `0x19`, `0x22` |
| `C0462` | `TORQ` | Zero-point / end-stop learn missing or invalid | Standstill check | Assist limited until learn passes | `0x31`, `0x22` |
| `C0465` | `ASSIST` | Assist torque outside calibrated envelope | 10 ms *(illustrative)* | Monotonic fade-out | `0x19`, `0x22` |
| `C0466` | `ASSIST` | Fade-out path or dual-inverted enable mismatch | Immediate | Independent hardware safing + red warning | `0x19`, `0x22` |
| `C0470` | `MCTR` | Phase current imbalance, shunt fault or desat | Immediate hardware + 5 ms SW confirmation *(illustrative)* | Safing relay open, zero PWM + red warning | `0x19`, `0x22`, `0x14` |
| `C0471` | `MCTR` | Inverter or motor over-temperature | 100 ms *(illustrative)* | Thermal derate then safing at 150 C *(illustrative)* | `0x19`, `0x22` |
| `C0472` | `MCTR` | Safing relay stuck closed / open | Immediate | Latch fault, inhibit assist on next cycle | `0x19`, `0x22` |
| `C0473` | `MCTR` | DC-link undervoltage / overvoltage | 50 ms *(illustrative)* | Assist clamp, no abrupt angle change | `0x19`, `0x22` |
| `U0121` *(baseline D2 code)* | `ADAS` / `ASSIST` | Lost or stale ADAS / VDC torque PDU | 100 ms timeout *(illustrative)* | Cancel ADAS torque, driver assist unaffected | `0x19`, `0x2A` |
| `C0480` | `ADAS` | E2E CRC / counter / alive counter failure | Immediate per PDU | Cancel ADAS torque | `0x19`, `0x22` |
| `C0481` | `ADAS` | SecOC MAC or freshness verification failure | Immediate per PDU | Cancel ADAS torque + security log | `0x19`, `0x22`, `0x29` |

**Warning mapping to UN R79:** red warning for failures impairing the main steering equipment (5.4.2.1.1), yellow for electrically detected defects not requiring the red signal (5.4.2.1.2), with symbol J 04 / ISO 2575:2000 where a symbol is used (5.4.2.1.3), and start-up illumination plus static self-test before extinguishing (5.4.2.1.4) ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26). For variants using full-power steering with electrical energy storage, the energy management system and figure-of-eight endurance provisions of UN R79 5.3.3.3–5.3.3.6 and the Supplement 8 proposal on electrical storage state assessment apply ([UNECE ECE-TRANS-WP.29-2025-62e](https://unece.org/sites/default/files/2025-04/ECE-TRANS-WP.29-2025-62e.pdf), accessed 2026-12-26).

---

## Reality Cross-Check

- **UN R79 failure behaviour is explicit and constrains the safe state.** Paragraph 5.3.2.1 requires no immediate change in steering angle when the engine stops or a part of the power-assisted transmission fails, and paragraph 5.3.1.3 permits a change in average steering ratio only if UN R79 6.2.6 steering effort is not exceeded; paragraph 5.4.1.1 requires a clear driver warning for non-mechanical faults ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26). This validates the monotonic assist fade-out and rules out abrupt torque cut as a safe state. Full-power-steering variants face stricter energy-storage endurance (24 / 25 figure-of-eight manoeuvres at 10 km/h, 40 m loops) and an energy-management warning regime under 5.3.3 and proposed Supplement 8 ([UNECE R079r5e](https://unece.org/sites/default/files/2024-04/R079r5e.pdf), [WP.29 2025-62e](https://unece.org/sites/default/files/2025-04/ECE-TRANS-WP.29-2025-62e.pdf), accessed 2026-12-26).
- **ASIL D is a published HARA outcome for EPS, not merely a catalogue label.** A column-drive EPS analysis rates unintended steering assist as ASIL D and derives a fault-tolerant interval from hazard testing ([IEEE SysCon 2013](https://doi.org/10.1109/syscon.2013.6549952), accessed 2026-12-26); the public generic steer-by-wire assessment assigns ASIL D to unintended self-steering, insufficient yaw, loss of lateral control and intermittent driver response, with 81 functional safety requirements and 145 candidate DTCs ([NHTSA DOT HS 812 576](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf), accessed 2026-12-26). The four-SWC partition and DTC set in this dossier are a derived superset, not a production certification claim.
- **ISO 21448 SOTIF is mandatory for the ADAS channel, not covered by ISO 26262.** ISO 21448:2022 addresses hazards from functional insufficiencies without E/E faults — including perception limitations, triggering conditions, reasonably foreseeable misuse and mode confusion — and explicitly excludes faults handled by ISO 26262 and cybersecurity threats ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26). Hence `REQ-EPS-FUN-002` and `SWC-CH-EPS-ADAS` include ODD/confidence cancellation and driver-override gates in addition to E2E / SecOC.
- **AUTOSAR CP R24-11 mechanisms map directly to the architecture.** The E2E Transformer is invoked by the RTE and invokes the E2E Library, which supports protection mechanisms adequate up to ASIL D; the specification warns that a receiving SWC ignoring E2E transformer return codes may consume corrupted data ([AUTOSAR CP SWS E2ELibrary](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [AUTOSAR CP SWS E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), accessed 2026-12-26). SecOC integrates at PduR, uses MAC and optional freshness values, and relies on CSM and key/counter management ([AUTOSAR CP SWS SecOC](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [AUTOSAR FO PRS SecOC](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), accessed 2026-12-26). E2E and SecOC are complementary: E2E detects random communication faults, SecOC detects forgery and replay.
- **Placement and catalogue reality.** The 153-ID catalogue treats `ECU-CH-EPS` as a dedicated `SAFETY-ISLAND` / `EDGE` item on an AURIX TC4x-class MCU ([master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), accessed 2026-12-26). Production vehicles commonly integrate EPS assist electronics with the column assembly while keeping the mechanical column fallback; hosting ASIL-D EPS on a shared ZCU would require certified hardware isolation and independent supply, which is why gate G2 fails for the primary path. The optional comfort-only co-hosting in G2 is a future architecture option, not a production claim.
- **Open calibration and evidence gaps.** FTTI (20 ms), assist fade ramp (200 ms), sensor divergence tolerances (0.8 Nm / 6 deg), debounce (20 ms), current and thermal limits (80 A / 105 C / 150 C), bus bitrates, E2E profile IDs, SecOC freshness resynchronisation, ADAS torque cap (3.0 Nm) and driver override threshold (3.5 Nm) are *(illustrative)* / *(assumption)* pending OEM HARA, FMEDA/DFA, sensor characterisation, vehicle network simulation, HIL timing measurement, thermal bench and regional type approval. The DTC numbers other than the baseline `C0460` / `U0121` are illustrative pending OEM J2012 allocation, and the SWE.4 defensive patterns are design guidance, not production-certified code.

---

## References

1. ISO 26262-3:2018 — Road vehicles, functional safety, Part 3: Concept phase (item definition, HARA, safety goals) — [iso.org](https://www.iso.org/standard/68385.html), [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-3-2018.pdf) — accessed 2026-12-26.
2. ISO 26262-4:2018 — Product development at the system level (TSR, technical safety concept, system architectural design) — [iso.org](https://www.iso.org/standard/68386.html), [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-4-2018.pdf) — accessed 2026-12-26.
3. ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5 Table 1 decomposition, Clause 7 dependent failures) — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
4. IEEE SysCon 2013 — ISO26262 application to electric steering development with a focus on Hazard Analysis (unintended steering assist ASIL-D, fault-tolerant interval) — [doi.org](https://doi.org/10.1109/syscon.2013.6549952) — accessed 2026-12-26.
5. NHTSA / Volpe DOT HS 812 576 (2018) — Functional Safety Assessment of a Generic Steer-by-Wire Steering System With Active Steering and Four-Wheel Steering Features (ASIL D safety goals, 81 FSRs, 145 candidate DTCs) — [nhtsa.gov PDF](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf) — accessed 2026-12-26.
6. UN Regulation No. 79 — Uniform provisions concerning the approval of vehicles with regard to steering equipment [2025/3], paragraphs 5.3.1–5.4.3 and Annex 6 — [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), [EUR-Lex PDF](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng/pdf), [UNECE R079r5e](https://unece.org/sites/default/files/2024-04/R079r5e.pdf), [R079r5am6e](https://unece.org/sites/default/files/2025-03/R079r5am6e.pdf) — accessed 2026-12-26.
7. UNECE WP.29 ECE-TRANS/WP.29/2025/62 — Proposal for Supplement 8 to the 04 series of UN R79 (electrical storage energy management and warning signals) — [unece.org PDF](https://unece.org/sites/default/files/2025-04/ECE-TRANS-WP.29-2025-62e.pdf) — accessed 2026-12-26.
8. ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html), [preview PDF](https://cdn.standards.iteh.ai/samples/77490/d9843a45e11947e0aa79aaf2f00b65a8/ISO-21448-2022.pdf), [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+21448-2022.pdf) — accessed 2026-12-26.
9. AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library and Specification of Module E2E Transformer — [E2ELibrary PDF](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [E2ETransformer PDF](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [FO RS E2E](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf) — accessed 2026-12-26.
10. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication, FO PRS SecOC, SWS RTE and TR Methodology — [CP SWS SecOC](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [FO PRS SecOC](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), [SWS RTE](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf), [TR Methodology](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf) — accessed 2026-12-26.
11. UNECE R156 — Uniform provisions concerning the approval of vehicles with regard to software updates (SUMS) — [unece.org PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
12. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html) — accessed 2026-12-26.
13. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [D2 V-Model derivation](../domains/02-chassis-braking-dynamics.md), [master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) — accessed 2026-12-26.

