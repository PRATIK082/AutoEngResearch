# ECU-EN-CTHERM Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ctherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ctherm.md).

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
