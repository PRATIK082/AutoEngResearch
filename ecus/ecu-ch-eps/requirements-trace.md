# ECU-CH-EPS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-eps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-eps.md).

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
