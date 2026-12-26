<!-- Implements: REQ-HV-FUN-001, REQ-HV-FUN-002, REQ-HV-FUN-003, REQ-HV-FUN-004, REQ-HV-FUN-005, REQ-HV-FUN-006, REQ-HV-PERF-001, REQ-HV-PERF-002, REQ-HV-PERF-003, REQ-HV-PERF-004, REQ-HV-PERF-005, REQ-HV-SAF-001, REQ-HV-SAF-002, REQ-HV-SAF-003, REQ-HV-SAF-004, REQ-HV-SAF-005, REQ-HV-SAF-006, REQ-HV-SEC-001, REQ-HV-SEC-002, REQ-HV-SEC-003, REQ-HV-SEC-004, REQ-HV-DIA-001, REQ-HV-DIA-002, REQ-HV-DIA-003, REQ-HV-DIA-004, REQ-HV-DIA-005, REQ-HV-CFG-001, REQ-HV-CFG-002, REQ-HV-CFG-003, REQ-HV-IF-001, REQ-HV-IF-002, REQ-HV-IF-003, REQ-HV-IF-004, REQ-HV-IF-005, REQ-HV-ENV-001, REQ-HV-ENV-002, REQ-HV-ENV-003, REQ-HV-ENV-004, ATP-HV-FUN-001, ATP-HV-SAF-001, HAZ-HV-01 -->

# Feature Specification: HV Battery Thermal-Runaway Detection, Isolation and Controlled Propulsion Derate

**Feature Branch**: `research/domain-ecu-vmodel-deep-research`  
**Feature Directory**: `book/01d-domain-ecu-vmodel/specs/101-hv-battery-thermal-safety/`  
**Created**: 2026-12-26  
**Status**: Approved  
**Toolchain**: GitHub Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 (plain-code tool reference; local tooling files are not linked)  
**Canonical Baseline**: [153-ID ECU / vECU / ZCU / HPC Master Catalogue](../../../../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D1 Powertrain V-Model](../../../../book/01d-domain-ecu-vmodel/domains/01-powertrain-propulsion.md) · [D6 Energy, Charging & Thermal V-Model](../../../../book/01d-domain-ecu-vmodel/domains/06-energy-charging-thermal.md) · [D7 Zonal & HPC V-Model](../../../../book/01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md) · [D8 Safety, Cyber, OTA & Diagnostics V-Model](../../../../book/01d-domain-ecu-vmodel/domains/08-safety-cyber-ota-diagnostics.md) · [D6 Web Evidence](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md) · [Deep Research Protocol](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)

**Companion artifacts**: [plan.md](./plan.md) · [tasks.md](./tasks.md) · [design.md](./design.md) · [traceability-matrix.md](./traceability-matrix.md) · [level-chain.md](./level-chain.md)

---

## 1. Feature Goal and Safety Rationale

Provide a deterministic, ASIL-D capability that detects high-voltage (HV) traction-battery thermal-runaway precursors, requests maximum active battery cooling, executes a controlled propulsion and recuperation derate, opens the HV contactors in a defined sequence, warns the driver with sufficient egress margin, and preserves a verifiable diagnostic and forensic record.

**Normative anchors (accessed 2026-12-26):**
- UN Regulation No. 100, 05 series (EUR-Lex 2026/1695), paragraphs 5.2.3, 6.15, 6.15.1, 6.15.1.1 and 6.15.3.4: for a REESS with flammable electrolyte or alkali metal anodes, the vehicle shall provide a warning signal so occupants have time to exit; the pass criterion is no fire, explosion or smoke release into the passenger compartment within **5 minutes** following the warning signal, unless thermal propagation does not occur within 2 hours or cannot be triggered. Paragraph 6.15.1.1 requires the manufacturer to document the parameters (for example temperature, voltage or electrical current) that trigger the warning indication and to describe the warning system. Paragraphs 5.1.3.1 and 5.1.3.2 set minimum isolation resistance of **100 Ω/V DC** and **500 Ω/V AC** (500 Ω/V combined AC/DC unless additional AC protection). [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng), accessed 2026-12-26.
- ISO 6469-3:2021 clauses 6.3.2.1, 6.3.2.2, 6.3.4 and 10.3/10.4: identical 100 Ω/V DC and 500 Ω/V AC isolation ratios; periodic or continuous isolation monitoring with driver warning when the minimum cannot be maintained over life; de-energization of live parts to below **30 V AC / 60 V DC** or **≤ 0.2 J** stored energy with touch current **≤ 2 mA AC / ≤ 10 mA DC**. [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), accessed 2026-12-26; [clause text](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021), accessed 2026-12-26.
- ISO 26262-3:2018 explicitly excludes electric shock, fire, smoke, heat, radiation, toxicity, flammability and energy-release hazards unless directly caused by malfunctioning E/E behaviour; ISO 26262 functional safety therefore complements, and does not replace, ISO 6469-3 and UN R100 electrical and thermal safety. [ISO 26262:2018 package](https://www.iso.org/publication/PUB200262.html), accessed 2026-12-26.
- ISO 26262-9:2018 clause 5.4.9 and Table 1 / Figure 2 permit ASIL D decomposition into `ASIL C(D) + ASIL A(D)`, `ASIL B(D) + ASIL B(D)` or `ASIL D(D) + QM(D)` subject to dependent failure analysis (clause 5.4.3), with hardware architectural metrics evaluated against the original ASIL (clause 5.4.5). [ISO 26262-9:2018 preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf), accessed 2026-12-26; [Table 1 summary](https://community.infineon.com/t5/Knowledge-Base-Articles/ASIL-decomposition-ISO-26262/ta-p/852405), accessed 2026-12-26.

**Value discipline:** every numeric threshold, FTTI, latency, voltage, current, temperature and DTC identifier not quoted from the cited standards is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA, HV-architecture calibration and UN R100 Annex 9K thermal-propagation validation.

---

## 2. Scope, Placement Gates and Non-Goals

### 2.1 In-scope canonical ECU / vECU / ZCU / HPC IDs

| Canonical ID | Role in this feature | Catalogue ASIL / Host | Placement gate |
|---|---|---|---|
| `ECU-PT-BMS` | Master BMS: cell temperature/rise-rate and isolation corroboration, thermal-runaway state machine, contactor demand, propulsion derate ceiling | ASIL-D / EDGE-LOCAL | G1 + G4 |
| `ECU-PT-CMU` | Cell monitoring slaves: per-cell voltage and temperature acquisition over IsoSPI / daisy-chain | ASIL-D / EDGE-LOCAL | G1 |
| `ECU-PT-HV-JB` | HV junction box / PDU: main and charge contactor drivers, HVIL, precharge and active discharge supervision | ASIL-D / EDGE-LOCAL | G1 + G4 |
| `ECU-PT-MCU` | Traction inverter: torque ceiling enforcement, gate-driver disable, DC-link active discharge | ASIL-D / EDGE-LOCAL | G1 |
| `ECU-EN-DCDC` | HV-to-LV converter: 12 V critical-rail sustain during isolation and derate | ASIL-D / EDGE-LOCAL | G1 |
| `ECU-EN-BTHERM` | Battery thermal loop: maximum coolant flow command and precursor corroboration | ASIL-D / EDGE-LOCAL | G1 + G4 |
| `ECU-EN-CTHERM` | Cabin thermal / PTC heater: PTC shedding so battery cooling and 12 V budget win | ASIL-B / ZCU-FL | G2 |
| `ECU-EN-COOLP` | Coolant pump and valve actuator: maximum battery-loop flow execution and stall feedback | ASIL-B / ZCU-FR / ZCU-RR | G2 |
| `ECU-EN-TSUP` | Thermal supervisor vECU: cross-loop arbitration and derate ceiling publication | ASIL-B / HPC-CENTRAL | G3 |
| `ECU-CH-BBW` | Brake-by-Wire ECU: friction-fill compensation when regenerative torque is inhibited | ASIL-D / SAFETY-ISLAND | G1 + G4 |
| `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | Regional gateway, eFuse shedding, local actuator routing and warning distribution | ASIL-D / ZCU-* | G2 (+ G4 for local safety island) |
| `HPC-CENTRAL` | Orchestration, thermal arbitration, driver-warning presentation coordination, EDR handoff | ASIL-D supervisor / HPC-CENTRAL | G3 |
| `ECU-SY-SAFE` | Independent safety supervisor: hard-wired emergency shutdown and dual-channel supervisory gate | ASIL-D / SAFETY-ISLAND | G4 |
| `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-HSM`, `ECU-SY-EDR` | UDS routing, DTC/DFC and FiM inhibition, key/certificate storage, forensic latch | ASIL-B / SEC · ASIL-D / SEC | G3 + G4 |
| `ECU-NW-DIAG`, `ECU-NW-CGW` | DoIP/UDS gateway routing and translation to CAN FD targets | ASIL-B / SEC | G3 |
| `ECU-EN-CCM`, `ECU-EN-OBC` | Charge-port interlock and charging-session abort via ISO 15118-20 EVCC | ASIL-D / ZCU-RR · EDGE-LOCAL | G2 + G3 |
| `ECU-IF-IC` | Cluster warning tell-tale and text presentation (UN R100 paragraph 5.2.3) | ASIL-B / HPC-COCKPIT | G3 |

### 2.2 Non-goals

Cell chemistry design, pack mechanical venting design, thermal-propagation physical test execution (UN R100 Annex 9K), battery cell manufacturing quality, OTA campaign backend ownership, and general vehicle power-mode arbitration outside the thermal-runaway event. The feature consumes the OEM-documented warning trigger parameters required by UN R100 paragraph 6.15.1.1 as calibration inputs.

---

## 3. Use-Case Catalogue (`UC-HV-*`)

| Use case | Title | Primary actors (canonical IDs) | Preconditions | Postconditions / observable outcome | Realises |
|---|---|---|---|---|---|
| `UC-HV-01` | Cell overtemperature precursor detection and graded derate | `ECU-PT-CMU`, `ECU-PT-BMS`, `ECU-EN-TSUP` | Drive or charge active; valid cell temperature vector *(assumption)* | Graded charge/discharge ceiling reduction before isolation; Dem precursor event | `REQ-HV-FUN-001`, `REQ-HV-SAF-001` |
| `UC-HV-02` | Rapid temperature-rise-rate and propagation precursor escalation | `ECU-PT-CMU`, `ECU-PT-BMS`, `ECU-EN-BTHERM` | Two or more adjacent cells exceeding calibrated rise-rate *(illustrative)* | Transition to PRECURSOR/ISOLATE; maximum coolant flow; driver warning | `REQ-HV-FUN-002`, `REQ-HV-SAF-002` |
| `UC-HV-03` | Multi-signal corroboration of thermal runaway (temperature, voltage, isolation, gas/vent if fitted) | `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-SY-SAFE` | At least two independent precursor channels agree *(assumption)* | Latched thermal-runaway confirmation; independent hard-wired shutdown demand | `REQ-HV-FUN-003`, `REQ-HV-SAF-003` |
| `UC-HV-04` | Controlled propulsion torque derate and zero-torque ramp | `ECU-PT-BMS`, `ECU-PT-VCU`, `ECU-PT-MCU`, `ZCU-FL/FR/RL/RR` | Propulsion READY; E2E-valid torque channel | Monotonic torque ceiling decay to zero within FTTI *(illustrative)*; no torque reversal spike | `REQ-HV-FUN-004`, `REQ-HV-PERF-001` |
| `UC-HV-05` | Regenerative braking inhibition and friction-fill handover | `ECU-PT-BMS`, `ECU-EN-TSUP`, `ECU-CH-BBW`, `ECU-PT-MCU` | Driver brake demand with regen active | Regen torque clamped to zero; `ECU-CH-BBW` friction torque compensates with E2E protection | `REQ-HV-FUN-005`, `REQ-HV-SAF-004` |
| `UC-HV-06` | Active battery cooling request and cabin-heater shedding | `ECU-PT-BMS`, `ECU-EN-BTHERM`, `ECU-EN-TSUP`, `ECU-EN-COOLP`, `ECU-EN-CTHERM`, `ZCU-FL`, `ZCU-FR`, `ZCU-RR` | Coolant loop available; cabin PTC active *(assumption)* | Battery loop at maximum pump duty and valve position; cabin PTC cut; pump stall diagnosed | `REQ-HV-FUN-006`, `REQ-HV-ENV-003` |
| `UC-HV-07` | HV contactor open sequencing with gate-off first | `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-PT-MCU`, `ECU-EN-DCDC`, `ECU-SY-SAFE` | Isolation event or confirmed precursor; HV DC link energised | Gate drivers disabled before main contactors open; active discharge confirms safe voltage | `REQ-HV-FUN-007`, `REQ-HV-PERF-004` |
| `UC-HV-08` | Independent hard-wired emergency HV shutdown | `ECU-SY-SAFE`, `ECU-PT-HV-JB`, `ECU-PT-MCU`, `ECU-EN-DCDC` | `ECU-PT-BMS` unresponsive or CAN FD lost | Independent hard-wired cut path opens contactors and disables gates without HPC or Ethernet | `REQ-HV-SAF-003`, `REQ-HV-PERF-002` |
| `UC-HV-09` | Driver warning, controlled pull-over advisory and egress margin | `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR`, `ECU-IF-IC`, `ECU-PT-BMS` | Warning condition latched; active driving possible mode | Audible and visual warning with lamp check per UN R100 5.2.3; ≥5 min margin before hazardous condition per UN R100 6.15.3.4 | `REQ-HV-SAF-005`, `REQ-HV-PERF-003` |
| `UC-HV-10` | Charging-session abort and EVCC stop request | `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-EN-ISO15118`, `ECU-PT-BMS`, `ECU-PT-HV-JB` | AC or DC charge session active | TLS 1.3 EVCC session stop, CP duty end, charge contactor open, connector lockout until reset | `REQ-HV-FUN-006`, `REQ-HV-SEC-003` |
| `UC-HV-11` | 12 V critical-rail preservation and staged load shedding | `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ZCU-FL/FR/RL/RR`, `ECU-PT-BMS` | HV contactors opening; 12 V transient | Critical rail sustained from `ECU-EN-DCDC` / 12 V buffer; non-critical zonal channels shed | `REQ-HV-ENV-004`, `REQ-HV-FUN-006` |
| `UC-HV-12` | Zone or HPC loss fallback to local ASIL-D loop | `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `ECU-SY-SAFE`, `ECU-PT-BMS` | Loss of one ZCU heartbeat or HPC SOME/IP supervision | Local BMS/HV-JB/MCU loop completes derate and isolation with degraded HMI | `REQ-HV-SAF-006`, `REQ-HV-IF-004` |
| `UC-HV-13` | Authenticated workshop diagnostics and `0x29` / `0x27` coexistence | `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-HSM`, `ECU-PT-BMS` | DoIP routing activation; standstill and voltage gates *(assumption)* | Read-only `0x19` DTC/snapshot unrestricted; privileged `0x2E`/`0x2F`/`0x31` require `0x29` PKI auth or legacy `0x27` with role gating | `REQ-HV-DIA-001`, `REQ-HV-DIA-002`, `REQ-HV-SEC-004` |
| `UC-HV-14` | Sensor plausibility, E2E corruption and welded-contact handling | `ECU-PT-CMU`, `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-SY-SAFE` | Injected CRC/counter error, stuck sensor or welded contactor | Safe substitution, Dem report, dual-channel contactor feedback check, lockout | `REQ-HV-IF-002`, `REQ-HV-DIA-003` |
| `UC-HV-15` | Variant calibration and CRC-protected configuration | `ECU-PT-BMS`, `ECU-EN-TSUP`, `HPC-CENTRAL` | Variant `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` | Correct cell-map, cooling-capacity and derate table loaded; CRC fault blocks propulsion | `REQ-HV-CFG-001`, `REQ-HV-CFG-002` |
| `UC-HV-16` | Post-event forensic latch and authenticated lockout release | `ECU-SY-EDR`, `ECU-SY-DEM`, `ECU-PT-BMS`, `ECU-SY-DCM`, `ECU-SY-HSM` | Isolation event recorded; vehicle at standstill | Tamper-evident freeze-frame retained; reset requires authenticated service and physical service precondition *(assumption)* | `REQ-HV-DIA-004`, `REQ-HV-DIA-005` |

---

## 4. Requirements (`REQ-HV-*`)

### 4.1 Functional requirements

| ID | Requirement statement | Level / Allocation | ASIL / Priority | Verification | Source / Trace |
|---|---|---|---|---|---|
| `REQ-HV-FUN-001` | `ECU-PT-BMS` shall acquire per-cell temperature and voltage from `ECU-PT-CMU` and compute a graded thermal precursor severity from calibrated thresholds and hysteresis *(illustrative)*. | SYS.1 / SWE.1 · `ECU-PT-BMS`, `ECU-PT-CMU` | ASIL-D / P0 | `ATP-HV-FUN-001`, SIL threshold sweep | UN R100 6.15.1.1 documentation duty; `UC-HV-01`; [D1 domain](../../../../book/01d-domain-ecu-vmodel/domains/01-powertrain-propulsion.md) |
| `REQ-HV-FUN-002` | `ECU-PT-BMS` shall evaluate cell temperature rise rate and cross-cell spread and escalate to the propagation-precursor state when calibrated multi-cell criteria are met *(illustrative)*. | SYS.1 / SWE.1 · `ECU-PT-BMS`, `ECU-EN-BTHERM` | ASIL-D / P0 | `ATP-HV-FUN-002`, HIL rise-rate ramp | `UC-HV-02`; UN R100 6.15.1 |
| `REQ-HV-FUN-003` | `ECU-PT-BMS` shall corroborate thermal-runaway confirmation with at least two independent channels among cell temperature, cell voltage, isolation resistance and optional vent detection *(assumption)* and latch the confirmation. | SYS.2 / SWE.1 · `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-SY-SAFE` | ASIL-D / P0 | `ATP-HV-FUN-003`, HIL dual-fault injection | `UC-HV-03`; ISO 6469-3 6.3.2.2 |
| `REQ-HV-FUN-004` | `ECU-PT-BMS` shall publish a monotonically decreasing propulsion torque and charge/discharge current ceiling to `ECU-PT-VCU` and `ECU-PT-MCU` via E2E-protected CAN FD, with zero-torque as the isolation ceiling. | SYS.2 / SWE.1 · `ECU-PT-BMS`, `ECU-PT-MCU`, `ZCU-*` | ASIL-D / P0 | `ATP-HV-FUN-004`, HIL torque trace | `UC-HV-04`; ISO 26262-4:2018 |
| `REQ-HV-FUN-005` | `ECU-PT-BMS` AND `ECU-EN-TSUP` shall inhibit regenerative torque on thermal-runaway confirmation and request friction braking compensation from `ECU-CH-BBW`, which shall blend friction torque under UN R13-H / ECE 13H brake-distribution constraints *(assumption for allocation)*. | SYS.2 / SWE.1 · `ECU-CH-BBW`, `ECU-PT-MCU`, `ECU-EN-TSUP` | ASIL-D / P0 | `ATP-HV-FUN-005`, brake-blend HIL | `UC-HV-05`; [D6 web evidence §2.5](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md) |
| `REQ-HV-FUN-006` | `ECU-PT-BMS` shall request maximum battery coolant flow from `ECU-EN-BTHERM` / `ECU-EN-TSUP`, which shall prioritise the battery loop over cabin thermal demand and command `ECU-EN-CTHERM` PTC shedding and `ECU-EN-COOLP` pump maximum duty. | SYS.2 / SWE.1 · `ECU-EN-BTHERM`, `ECU-EN-TSUP`, `ECU-EN-COOLP`, `ECU-EN-CTHERM`, `ZCU-FL/FR/RR` | ASIL-D battery path / ASIL-B cabin path / P0 | `ATP-HV-FUN-006`, thermal-loop HIL | `UC-HV-06`, `UC-HV-10`; D6 ITMS evidence |
| `REQ-HV-FUN-007` | On confirmed thermal runaway, `ECU-PT-BMS` AND `ECU-SY-SAFE` shall command `ECU-PT-MCU` and `ECU-EN-DCDC` gate-driver disable before `ECU-PT-HV-JB` opens main positive and negative contactors, followed by active DC-link discharge and contactor-status confirmation. | SYS.2 / SWE.2 · `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-PT-MCU`, `ECU-EN-DCDC`, `ECU-SY-SAFE` | ASIL-D / P0 | `ATP-HV-FUN-007`, HV bench sequencing | `UC-HV-07`; ISO 6469-3 6.3.4; ISO 26262-9 Table 1 `ASIL B(D) + ASIL B(D)` *(illustrative decomposition)* |

### 4.2 Performance and timing requirements

| ID | Requirement statement | Level / Allocation | ASIL / Priority | Verification | Source / Trace |
|---|---|---|---|---|---|
| `REQ-HV-PERF-001` | From precursor confirmation to zero torque demand at `ECU-PT-MCU`, the end-to-end latency shall be within the OEM HARA FTTI *(illustrative: <= 20 ms; CAN FD cycle 2 ms, MCU gate-off <= 5 ms)* and monotonically decreasing without torque reversal. | SYS.2 / SWE.1 · `ECU-PT-BMS`, `ECU-PT-MCU`, `ZCU-*` | ASIL-D / P0 | `ATP-HV-PERF-001`, HIL timestamped fault injection | `UC-HV-04`; [D6 domain §3.2](../../../../book/01d-domain-ecu-vmodel/domains/06-energy-charging-thermal.md) |
| `REQ-HV-PERF-002` | The hard-wired emergency shutdown path via `ECU-SY-SAFE` to `ECU-PT-HV-JB` shall assert within FTTI independently of Ethernet and `HPC-CENTRAL` availability *(illustrative: <= 20 ms)*. | SYS.2 / HWE · `ECU-SY-SAFE`, `ECU-PT-HV-JB` | ASIL-D / P0 | `ATP-HV-PERF-002`, power-cut HIL | `UC-HV-08`; G1/G4 placement gates |
| `REQ-HV-PERF-003` | The driver warning shall be activated at thermal-runaway confirmation or reliably identified thermal propagation so that no fire, explosion or smoke enters the passenger compartment within **5 minutes** following the warning signal, per UN R100 paragraph 6.15.1 and 6.15.3.4 *(Standard)*. | SYS.1 / SYS.2 · `HPC-CENTRAL`, `ZCU-*`, `ECU-IF-IC`, `ECU-PT-BMS` | ASIL-D safety-related warning / P0 | `ATP-HV-PERF-003`, UN R100 Annex 9K type-approval evidence | UN R100 6.15.1, 6.15.3.4 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng), accessed 2026-12-26 |
| `REQ-HV-PERF-004` | Gate-driver disable shall precede main contactor separation by a calibrated guard interval *(illustrative: >= 5 ms)*; DC-link voltage shall fall below the ISO 6469-3 de-energization envelope after active discharge *(Standard: < 30 V AC / < 60 V DC or <= 0.2 J with <= 2 mA AC / <= 10 mA DC)*. | SYS.2 / HWE · `ECU-PT-HV-JB`, `ECU-PT-MCU`, `ECU-EN-DCDC` | ASIL-D / P0 | `ATP-HV-PERF-004`, HV bench oscilloscope trace | ISO 6469-3:2021 6.3.4, accessed 2026-12-26; `UC-HV-07` |
| `REQ-HV-PERF-005` | Diagnostic response timing shall meet ISO 14229-2 `P2Server = 50 ms` and `P2*Server = 5000 ms` *(Standard)* even while the thermal safety loop runs at ASIL-D priority. | SWE.1 / SWE.2 · `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-PT-BMS` | ASIL-B / P1 | `ATP-HV-PERF-005`, UDS timing test under load | ISO 14229-2 timing; `UC-HV-13` |

### 4.3 Safety requirements (ISO 26262 / UN R100 / ISO 6469-3)

| ID | Requirement statement | Level / Allocation | ASIL / FTTI | Verification | Source / Trace |
|---|---|---|---|---|---|
| `REQ-HV-SAF-001` | **Safety Goal 1:** prevent uncontrolled HV energy release, electric shock and fire/smoke hazard caused by malfunctioning E/E behaviour during a thermal event; safe state = gate drivers disabled, HV contactors open, active discharge complete, propulsion torque zero, driver warned. | SYS.1 · `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-PT-MCU`, `ECU-SY-SAFE` | ASIL-D *(illustrative pending OEM HARA)* / FTTI <= 20 ms *(illustrative)* | `ATP-HV-SAF-001`, HARA, FTA, HIL | ISO 26262-3:2018; ISO 6469-3:2021; UN R100 6.15 |
| `REQ-HV-SAF-002` | **Technical Safety Requirement:** decompose the ASIL-D isolation-and-derate requirement into sufficiently independent redundant channels `ASIL B(D)` in `ECU-PT-BMS` and `ASIL B(D)` in `ECU-SY-SAFE` + `ECU-PT-HV-JB` *(illustrative decomposition)*, with dependent failure analysis per ISO 26262-9 clause 5.4.3 and hardware safety metrics retained at ASIL D per clause 5.4.5. | SYS.2 / HWE · `ECU-PT-BMS`, `ECU-SY-SAFE`, `ECU-PT-HV-JB` | `ASIL B(D) + ASIL B(D)` *(illustrative; ASIL D parent)* | `ATP-HV-SAF-002`, DFA/FTA, fault injection | ISO 26262-9:2018 Table 1 / Figure 2 / 5.4.3 / 5.4.5 [preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf), accessed 2026-12-26 |
| `REQ-HV-SAF-003` | The independent `ECU-SY-SAFE` channel shall use separate 12 V supply, independent clock and hard-wired shutdown output to enforce contactor opening when `ECU-PT-BMS` supervision fails, with no software dependency on `HPC-CENTRAL` or `ZCU-*`. | SYS.2 / HWE · `ECU-SY-SAFE`, `ECU-PT-HV-JB` | ASIL-D / FTTI <= 20 ms *(illustrative)* | `ATP-HV-SAF-003`, independent-supply power-cut HIL | G1/G4 gates; `UC-HV-08` |
| `REQ-HV-SAF-004` | Deceleration demand shall never be lost during regen inhibition: `ECU-CH-BBW` shall execute friction fill with E2E-protected brake torque commands and brake-force distribution within UN R13-H / ECE 13H *(allocation assumption)*. | SYS.2 / SWE.1 · `ECU-CH-BBW`, `ECU-PT-MCU`, `ECU-EN-TSUP` | ASIL-D / FTTI <= 20 ms *(illustrative)* | `ATP-HV-SAF-004`, brake HIL and vehicle test | `UC-HV-05`; [D6 web evidence §2.5](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md) |
| `REQ-HV-SAF-005` | The warning strategy and its trigger parameters (cell temperature, voltage, current, rise rate) shall be documented for type approval per UN R100 paragraph 6.15.1.1, with optical warning visibility and lamp check per paragraph 5.2.3 *(Standard)*. | SYS.1 / SYS.2 · `ECU-PT-BMS`, `HPC-CENTRAL`, `ECU-IF-IC` | ASIL-D safety-related / at confirmation | `ATP-HV-SAF-005`, documentation review + tell-tale bench/vehicle test | UN R100 5.2.3, 6.15.1.1 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng), accessed 2026-12-26 |
| `REQ-HV-SAF-006` | Loss of any single `ZCU-*` or of `HPC-CENTRAL` SOME/IP supervision shall not prevent local completion of the safe state by `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-PT-MCU` and `ECU-SY-SAFE`. | SYS.2 · `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `ECU-SY-SAFE` | ASIL-D / within FTTI | `ATP-HV-SAF-006`, single-zone and HPC power-cut HIL | `UC-HV-12`; [D7 domain](../../../../book/01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md) |

### 4.4 Security requirements (ISO/SAE 21434 / UN R155 / AUTOSAR)

| ID | Requirement statement | Level / Allocation | ASIL / Priority | Verification | Source / Trace |
|---|---|---|---|---|---|
| `REQ-HV-SEC-001` | Safety-relevant CAN FD signals (`bms_derate`, `tr_confirm`, `hvil_ok`, `brake_fill_req`) shall be integrity- and freshness-protected with SecOC or AUTOSAR E2E *(profile illustrative)* and authenticated zone/Ethernet traffic with MACsec where SOME/IP carries thermal arbitration. | SYS.2 / SWE.1 · all in-scope ECUs | SEC with ASIL-D interface / P0 | `ATP-HV-SEC-001`, bus fuzzing and replay injection | ISO/SAE 21434:2021 [ISO](https://www.iso.org/standard/70918.html), accessed 2026-12-26; `UC-HV-14` |
| `REQ-HV-SEC-002` | UDS `0x29` Authentication with PKI certificates shall be the preferred gate for privileged thermal calibration writes, routine control and lockout release, while legacy `0x27` SecurityAccess may coexist for backward-compatible service tools under role-based authorization in `ECU-SY-DCM`; denial shall return NRC `0x33` or the configured generic authentication NRC. | SYS.2 / SWE.1 · `ECU-SY-DCM`, `ECU-SY-HSM`, `ECU-NW-DIAG` | SEC / P1 | `ATP-HV-SEC-002`, AUTH/SECURITYACCESS matrix test | AUTOSAR CP R24-11 Dcm `SWS_Dcm_01559`, `SWS_Dcm_00252`, `SWS_Dcm_00217`, `SWS_Dcm_01522`, `SWS_Dcm_01560` [SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), accessed 2026-12-26 |
| `REQ-HV-SEC-003` | Charging-session abort over ISO 15118-20 shall be executed on an authenticated TLS 1.3 mutual-X.509 channel with `ECU-EN-ISO15118` acting as EVCC TLS client; TLS 1.2 shall be restricted to ISO 15118-2 backward compatibility and never for a `-20` session. | SYS.2 / SWE.2 · `ECU-EN-ISO15118`, `ECU-EN-CCM`, `ECU-PT-BMS` | SEC / P1 | `ATP-HV-SEC-003`, EVCC/SECC conformance and negative TLS test | ISO 15118-20 `[V2G20-1264]`, `[V2G20-2362]` [full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), accessed 2026-12-26; [CharIN TLS guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf), accessed 2026-12-26 |
| `REQ-HV-SEC-004` | No diagnostic, OTA or external command shall be able to clear a latched thermal-runaway lockout, disable `ECU-SY-SAFE` supervision or raise the propulsion ceiling above the BMS-computed envelope; security events shall be logged to `ECU-SY-EDR`. | SYS.2 / SWE.1 · `ECU-SY-SAFE`, `ECU-PT-BMS`, `ECU-SY-EDR`, `ECU-SY-DCM` | SEC with ASIL-D safety interface / P0 | `ATP-HV-SEC-004`, penetration and privilege-escalation test | UN R155 CSMS; `UC-HV-13`, `UC-HV-16` |

### 4.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / Dem / FiM)

| ID | Requirement statement | Level / Allocation | ASIL / Priority | Verification | Source / Trace |
|---|---|---|---|---|---|
| `REQ-HV-DIA-001` | `ECU-SY-DCM` shall support `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x3E`, `0x84` and `0x85` over DoCAN and DoIP gateway routing, with symbolic DTC names allocated to numeric OEM codes at `SYS.2` *(illustrative placeholders)*. | SWE.1 / SWE.2 · `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-NW-CGW` | ASIL-B / P1 | `ATP-HV-DIA-001`, UDS conformance suite | ISO 14229-1:2020 [ISO](https://www.iso.org/standard/72439.html), accessed 2026-12-26; [D8 domain](../../../../book/01d-domain-ecu-vmodel/domains/08-safety-cyber-ota-diagnostics.md) |
| `REQ-HV-DIA-002` | Dem events `DTC-HV-TR-PRECURSOR`, `DTC-HV-TR-CONFIRMED`, `DTC-HV-ISO-LOW`, `DTC-HV-CONTACTOR-STUCK`, `DTC-HV-COOLP-STALL`, `DTC-HV-E2E-LOSS` *(all illustrative symbolic names)* shall store freeze-frame snapshots of cell temperature maximum, rise rate, isolation resistance, DC-link voltage and torque ceiling. | SWE.1 / SWE.2 · `ECU-SY-DEM`, `ECU-PT-BMS`, `ECU-PT-HV-JB` | ASIL-D / P0 | `ATP-HV-DIA-002`, `0x19` snapshot readout after HIL injection | AUTOSAR CP R24-11 Dem; UN R100 6.15.1.1 evidence |
| `REQ-HV-DIA-003` | `ECU-SY-DEM` shall notify `FiM_DemTriggerOnEventStatus` on monitoring-status changes so that thermal-event inhibition masks propulsion, regen and cabin-heater function entities until the Dem healing criteria are satisfied. | SWE.2 / SWE.3 · `ECU-SY-DEM`, `ECU-PT-BMS`, `ECU-EN-CTHERM` | ASIL-D / P0 | `ATP-HV-DIA-003`, FiM inhibition integration test | AUTOSAR CP R24-11 Dem `SWS_Dem_00029`, `SWS_Dem_01325`; FiM `SWS_Fim_00100` [Dem SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), accessed 2026-12-26 |
| `REQ-HV-DIA-004` | `0x22` ReadDataByIdentifier shall expose calibration-version CRC, precursor severity, coolant-flow request, contactor state, isolation resistance and authentication state; `0x31` RoutineControl for contactor actuation and coolant-pump test shall be gated on `0x29` authentication and standstill. | SWE.2 · `ECU-SY-DCM`, `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-EN-COOLP` | ASIL-B / P1 | `ATP-HV-DIA-004`, DID/RID conformance and denial test | `UC-HV-13`; ISO 14229-1 |
| `REQ-HV-DIA-005` | A latched thermal-runaway lockout shall be cleared only by an authenticated lockout-release routine with documented service preconditions *(assumption)* and shall write a tamper-evident event to `ECU-SY-EDR` before releasing the inhibit. | SWE.3 / SWE.4 · `ECU-SY-EDR`, `ECU-SY-DCM`, `ECU-PT-BMS` | ASIL-D / SEC / P1 | `ATP-HV-DIA-005`, auth-negative and forensic audit test | `UC-HV-16`; UN R155 / UN R156 evidence lifecycle |

### 4.6 Configuration and variant requirements

| ID | Requirement statement | Level / Allocation | ASIL / Priority | Verification | Source / Trace |
|---|---|---|---|---|---|
| `REQ-HV-CFG-001` | Configuration shall select cell-map topology, HV nominal class, precursor thresholds, coolant-capacity curve and derate hysteresis per `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`, with CRC-32 over the configuration blob before actuation *(CRC choice illustrative)*. | SYS.2 / SWE.1 · `ECU-PT-BMS`, `ECU-EN-TSUP`, `HPC-CENTRAL` | ASIL-D for safety parameters / P0 | `ATP-HV-CFG-001`, NvM CRC corruption and variant matrix test | [Variant allocation](../../../../book/01b-vehicle-variants/README.md); `UC-HV-15` |
| `REQ-HV-CFG-002` | If configuration CRC fails or variant identifiers disagree across `ECU-PT-BMS`, `ECU-EN-TSUP` and `HPC-CENTRAL`, propulsion and charging shall remain inhibited and a Dem configuration fault shall be latched. | SYS.2 / SWE.3 · `ECU-PT-BMS`, `ECU-EN-TSUP` | ASIL-D / P0 | `ATP-HV-CFG-002`, mismatch injection | `UC-HV-15` |
| `REQ-HV-CFG-003` | The UN R100 paragraph 6.15.1.1 warning-trigger parameter set shall be versioned, signed and traceable to the type-approval documentation of the selected pack chemistry *(assumption for signing authority)*. | SYS.1 / SWE.1 · `ECU-PT-BMS`, `ECU-SY-HSM` | ASIL-D / SEC / P0 | `ATP-HV-CFG-003`, configuration-to-documentation audit | UN R100 6.15.1.1, accessed 2026-12-26 |

### 4.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Requirement statement | Level / Allocation | ASIL / Priority | Verification | Source / Trace |
|---|---|---|---|---|---|
| `REQ-HV-IF-001` | Safety-relevant CAN FD signals shall use little-endian byte order, explicit scaling, invalid-value substitution and AUTOSAR E2E profile P01 or SecOC freshness *(profile illustrative)*; SOME/IP thermal arbitration between `ECU-EN-TSUP`, `HPC-CENTRAL` and `ZCU-*` shall carry sequence numbers and service timestamps. | SYS.2 / SWE.1 · all in-scope ECUs | ASIL-D / P0 | `ATP-HV-IF-001`, interface conformance and E2E fault injection | [Protocol and stack matrix](../../../../book/01c-sdv-zonal-architecture/protocol-and-stack-matrix.md); `UC-HV-14` |
| `REQ-HV-IF-002` | `ECU-PT-BMS` shall check `ECU-PT-CMU` daisy-chain CRC, reception timeout and cell-voltage/cell-temperature plausibility before precursor evaluation; a single invalid sample shall not mask a valid adjacent-cell rise-rate alarm. | SWE.1 / SWE.3 · `ECU-PT-CMU`, `ECU-PT-BMS` | ASIL-D / P0 | `ATP-HV-IF-002`, sensor and daisy-chain fault injection | `UC-HV-14` |
| `REQ-HV-IF-003` | `ECU-PT-HV-JB` shall provide dual-inverted contactor feedback and HVIL status to `ECU-PT-BMS` and `ECU-SY-SAFE`; contactor closure shall be inhibited unless both channels agree on OPEN, HVIL is closed and isolation is above the 100 Ω/V DC / 500 Ω/V AC limits *(Standard)*. | SYS.2 / HWE · `ECU-PT-HV-JB`, `ECU-PT-BMS`, `ECU-SY-SAFE` | ASIL-D / P0 | `ATP-HV-IF-003`, welded-contact and HVIL-open bench test | ISO 6469-3 6.3.2.1; UN R100 5.1.3.1 |
| `REQ-HV-IF-004` | `ZCU-FL/FR/RL/RR` shall route local CAN FD/LIN actuator commands and forward SOME/IP supervision to `HPC-CENTRAL`; on zone-heartbeat loss *(illustrative: 3 misses / 60 ms)* the local zone safety island shall keep contactor and warning paths available. | SYS.2 / SWE.2 · `ZCU-*`, `HPC-CENTRAL`, `ECU-SY-SAFE` | ASIL-D / P0 | `ATP-HV-IF-004`, zone power-cut HIL | [D7 domain](../../../../book/01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md); `UC-HV-12` |
| `REQ-HV-IF-005` | All in-scope ECUs shall publish `Dem` events and `0x19` snapshot data through `ECU-SY-DCM` / `ECU-NW-DIAG` with consistent timebase from the vehicle gPTP grandmaster *(topology assumption)*. | SWE.2 / SWE.3 · `ECU-SY-DEM`, `ECU-NW-TSYNC` | ASIL-B / P2 | `ATP-HV-IF-005`, time-synchronised fault trace | `UC-HV-13` |

### 4.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Level / Allocation | ASIL / Priority | Verification | Source / Trace |
|---|---|---|---|---|---|
| `REQ-HV-ENV-001` | In-scope LV-powered ECUs shall operate over ISO 16750-2:2023 code A **6–16 V** with **18 V / 60 min** long-term overvoltage and defined reset behaviour under load dump *(Standard)*; critical-rail supervision shall hold `ECU-PT-BMS`, `ECU-SY-SAFE` and `ECU-PT-HV-JB` above the contactor hold minimum. | HWE / SYS.2 · all in-scope ECUs | ASIL-D / P0 | `ATP-HV-ENV-001`, ISO 16750-2 lab test and supply-dip HIL | [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf), accessed 2026-12-26 |
| `REQ-HV-ENV-002` | Equipment shall meet UN R10 07-series EMC immunity (**30 V/m over > 90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over > 90% of 2000–6000 MHz with 8 V/m minimum**) without spurious contactor opening or missed precursor detection *(Standard)*. | HWE / SYS.2 · `ECU-PT-BMS`, `ECU-PT-CMU`, `ECU-PT-HV-JB`, `ECU-SY-SAFE`, `ZCU-*` | ASIL-D / P0 | `ATP-HV-ENV-002`, EMC chamber test | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26; D6 web evidence §4 |
| `REQ-HV-ENV-003` | `ECU-EN-COOLP` shall command the calibrated battery-loop flow window *(study-specific 1.5–3.5 L/min, balanced point 2.5 L/min)* and report pump stall or flow-plausibility fault to `ECU-EN-BTHERM` and `ECU-SY-DEM`; coolant overtemperature shall trigger converter derate *(illustrative ceiling)*. | SYS.2 / HWE · `ECU-EN-COOLP`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM` | ASIL-B battery interface / ASIL-D precursor path / P1 | `ATP-HV-ENV-003`, thermal chamber and coolant-loss HIL | [R290 BTMS flow study](https://www.sciencedirect.com/science/article/pii/S0017931024009955), accessed 2026-12-26; D6 web evidence §2.6 |
| `REQ-HV-ENV-004` | During contactor opening, `ECU-EN-DCDC` and zonal eFuse channels shall preserve the 12 V critical rail for `ECU-PT-BMS`, `ECU-SY-SAFE`, `ECU-CH-BBW` and warning presentation, shedding non-critical cabin PTC and comfort loads first *(shed order assumption)*. | SYS.2 / HWE · `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ZCU-*`, `ECU-EN-CTHERM` | ASIL-D critical rail / P0 | `ATP-HV-ENV-004`, load-shed and voltage-dip HIL | D6 web evidence §2.2, §2.4; `UC-HV-11` |

---
`REQ-HV-ENV-001` and its verification plan respond to `G4-031` and `W3-033` on energy/thermal HIL fidelity and thermal-fault injection.

`REQ-HV-IF-001` specifies units, E2E protection and charger-interface semantics against `G2-012` and `W7-013`.

`REQ-HV-CFG-001` controls pack/calibration variant binding per `W7-024` to prevent wrong-variant flashing.

`REQ-HV-DIA-001` addresses the HV battery DTC-complexity and diagnostic-conformance gaps in `G4-029` and `W3-044`.

`REQ-HV-SEC-001` mitigates the charging-interface attack surface documented in `G4-025`.

`REQ-HV-SAF-001` closes the safety evidence of `G4-018`, `G4-024`, `G4-030` and `W7-004` for HV isolation, charging/BMS ASIL and ASIL-D assurance.

`REQ-HV-PERF-001` bounds detection and isolation timing against `G4-004` and `G4-005` on latency, false positives and sensor-placement fidelity.

`REQ-HV-FUN-001` derives from `G4-004`, `G4-018` and `G4-030` on thermal-runaway detection latency, isolation/contactor safety and propagation containment.

## 5. Acceptance Criteria (`ATP-HV-*`)

Each acceptance criterion pairs one or more `REQ-HV-*` with an observable test verdict and a `**Status**: Approved` gate. Detailed system, integration and unit case IDs are in [plan.md](./plan.md) and [traceability-matrix.md](./traceability-matrix.md).

| ID | Covers | Acceptance criterion | Test method / environment | Status |
|---|---|---|---|---|
| `ATP-HV-FUN-001` | `REQ-HV-FUN-001` | Graded severity transitions occur at calibrated temperature and voltage thresholds with hysteresis and no chatter over 1000 simulated cycles *(illustrative)*. | SIL threshold sweep + HIL cell simulation | **Status**: Approved |
| `ATP-HV-FUN-002` | `REQ-HV-FUN-002` | Multi-cell rise-rate ramp triggers PRECURSOR escalation and maximum cooling request before absolute overtemperature trip *(illustrative margin)*. | HIL thermal ramp | **Status**: Approved |
| `ATP-HV-FUN-003` | `REQ-HV-FUN-003` | Confirmation requires >= 2 independent channels; single-channel fault does not latch confirmation but logs a precursor event. | HIL dual-fault injection | **Status**: Approved |
| `ATP-HV-FUN-004` | `REQ-HV-FUN-004` | Torque ceiling is monotonic to zero, E2E-valid, and `ECU-PT-MCU` never exceeds the BMS ceiling by more than the calibrated tolerance *(illustrative)*. | HIL torque trace | **Status**: Approved |
| `ATP-HV-FUN-005` | `REQ-HV-FUN-005` | Regen torque reaches zero while `ECU-CH-BBW` friction torque covers demanded deceleration within brake-distribution limits *(assumption)*. | Brake HIL and vehicle test | **Status**: Approved |
| `ATP-HV-FUN-006` | `REQ-HV-FUN-006` | Battery loop reaches commanded maximum pump duty and cabin PTC is shed; charging power and propulsion derate are harmonised with thermal ceiling. | Thermal-loop HIL | **Status**: Approved |
| `ATP-HV-FUN-007` | `REQ-HV-FUN-007` | Oscilloscope trace proves gate-off before contactor separation, active discharge completion and dual-channel OPEN confirmation. | HV bench sequencing | **Status**: Approved |
| `ATP-HV-PERF-001` | `REQ-HV-PERF-001` | End-to-end precursor-to-zero-torque latency stays within OEM HARA FTTI *(illustrative: <= 20 ms)* at 100th percentile over worst-case bus load. | Timestamped HIL fault injection | **Status**: Approved |
| `ATP-HV-PERF-002` | `REQ-HV-PERF-002` | With `HPC-CENTRAL` and Ethernet powered down, `ECU-SY-SAFE` asserts hard-wired cut within FTTI *(illustrative: <= 20 ms)*. | Power-cut HIL | **Status**: Approved |
| `ATP-HV-PERF-003` | `REQ-HV-PERF-003` | Warning activates at confirmation/propagation identification; type-approval evidence shows no fire, explosion or cabin smoke within **5 minutes** following the signal *(Standard)* or fulfillment of UN R100 6.15.1 (b)/(c). | UN R100 Annex 9K evidence review + tell-tale test | **Status**: Approved |
| `ATP-HV-PERF-004` | `REQ-HV-PERF-004` | Guard interval between gate-off and contactor separation meets calibrated minimum *(illustrative: >= 5 ms)*; post-discharge voltage/energy is inside ISO 6469-3 6.3.4 limits *(Standard)*. | HV bench oscilloscope | **Status**: Approved |
| `ATP-HV-PERF-005` | `REQ-HV-PERF-005` | UDS `P2Server` / `P2*Server` timing holds during active ASIL-D thermal safety execution. | UDS timing test under load | **Status**: Approved |
| `ATP-HV-SAF-001` | `REQ-HV-SAF-001` | HARA/FTA demonstrate safe-state reachability for all single-point and dual-point E/E faults within the item boundary; HIL confirms safe state. | HARA/FTA review + HIL | **Status**: Approved |
| `ATP-HV-SAF-002` | `REQ-HV-SAF-002` | DFA evidences independence of `ECU-PT-BMS` and `ECU-SY-SAFE` + `ECU-PT-HV-JB` channels; hardware metrics evaluated against parent ASIL D per ISO 26262-9 5.4.5. | DFA/FTA audit + fault injection | **Status**: Approved |
| `ATP-HV-SAF-003` | `REQ-HV-SAF-003` | Independent supply/clock cut of `ECU-PT-BMS` still produces hard-wired contactor open and gate disable via `ECU-SY-SAFE`. | Independent-supply power-cut HIL | **Status**: Approved |
| `ATP-HV-SAF-004` | `REQ-HV-SAF-004` | No deceleration shortfall during regen removal; friction blend remains inside brake-distribution envelope *(assumption)*. | Brake HIL and vehicle test | **Status**: Approved |
| `ATP-HV-SAF-005` | `REQ-HV-SAF-005` | Warning trigger parameters and system description match type-approval documentation; optical tell-tale passes lamp check and daylight/night visibility per UN R100 5.2.3. | Documentation audit + bench/vehicle test | **Status**: Approved |
| `ATP-HV-SAF-006` | `REQ-HV-SAF-006` | Single-zone power cut or HPC loss does not block derate, contactor opening or hard-wired shutdown; degraded warning path is reported. | Single-zone and HPC power-cut HIL | **Status**: Approved |
| `ATP-HV-SEC-001` | `REQ-HV-SEC-001` | Replay, corruption and spoofing of safety CAN FD and SOME/IP messages are rejected with Dem event and no unsafe actuation. | Bus fuzzing / replay test | **Status**: Approved |
| `ATP-HV-SEC-002` | `REQ-HV-SEC-002` | `0x29` PKI auth and legacy `0x27` SecurityAccess coexist with role-gated privileges; unauthorised `0x2E`/`0x2F`/`0x31` return NRC `0x33` or generic auth NRC and do not actuate. | UDS auth matrix test | **Status**: Approved |
| `ATP-HV-SEC-003` | `REQ-HV-SEC-003` | Charging abort uses TLS 1.3 mutual X.509 with EVCC as TLS client; `-20` over TLS 1.2 or plaintext is rejected. | EVCC/SECC conformance and negative TLS test | **Status**: Approved |
| `ATP-HV-SEC-004` | `REQ-HV-SEC-004` | Diagnostic, OTA and external commands cannot clear lockout or raise torque ceiling; denial is recorded in `ECU-SY-EDR`. | Penetration and privilege-escalation test | **Status**: Approved |
| `ATP-HV-DIA-001` | `REQ-HV-DIA-001` | Full service matrix passes over DoCAN and DoIP gateway with correct NRC wrapping and ISO 14229-2 timing. | UDS conformance suite | **Status**: Approved |
| `ATP-HV-DIA-002` | `REQ-HV-DIA-002` | All six symbolic thermal DTCs store the required freeze-frame fields and are readable via `0x19`. | `0x19` snapshot readout after HIL injection | **Status**: Approved |
| `ATP-HV-DIA-003` | `REQ-HV-DIA-003` | Dem status change triggers FiM inhibition of propulsion, regen and cabin PTC entities, and releases only after healing. | FiM integration test | **Status**: Approved |
| `ATP-HV-DIA-004` | `REQ-HV-DIA-004` | DID readouts match measured internal state; contactor and pump RIDs deny unauthenticated or non-standstill requests. | DID/RID conformance and denial test | **Status**: Approved |
| `ATP-HV-DIA-005` | `REQ-HV-DIA-005` | Lockout reset succeeds only after authenticated routine with service preconditions and EDR write; all other attempts leave lockout latched. | Auth-negative and forensic audit test | **Status**: Approved |
| `ATP-HV-CFG-001` | `REQ-HV-CFG-001` | Each of the three variants loads its designated tables with valid CRC; cross-ECU variant IDs agree. | Variant matrix + NvM CRC test | **Status**: Approved |
| `ATP-HV-CFG-002` | `REQ-HV-CFG-002` | Corrupted configuration blob or variant mismatch inhibits propulsion and charging and stores a Dem fault. | CRC corruption injection | **Status**: Approved |
| `ATP-HV-CFG-003` | `REQ-HV-CFG-003` | Signed warning-trigger parameter version is traceable to UN R100 6.15.1.1 type-approval documentation. | Configuration-to-documentation audit | **Status**: Approved |
| `ATP-HV-IF-001` | `REQ-HV-IF-001` | CAN FD byte order, scaling, E2E/SecOC and SOME/IP sequence checks pass; corrupted frames are substituted and reported. | Interface conformance + fault injection | **Status**: Approved |
| `ATP-HV-IF-002` | `REQ-HV-IF-002` | Daisy-chain CRC/timeout/plausibility faults force safe substitution without suppressing an adjacent-cell alarm. | Sensor fault injection | **Status**: Approved |
| `ATP-HV-IF-003` | `REQ-HV-IF-003` | Welded contactor or HVIL-open precludes closure and reports dual-channel feedback mismatch. | Welded-contact and HVIL bench test | **Status**: Approved |
| `ATP-HV-IF-004` | `REQ-HV-IF-004` | Zone-heartbeat loss keeps local contactor and warning paths live and reports degraded supervision. | Zone power-cut HIL | **Status**: Approved |
| `ATP-HV-IF-005` | `REQ-HV-IF-005` | Fault snapshots across ECUs share a consistent gPTP-derived timebase within the calibrated tolerance *(assumption)*. | Time-synchronised fault trace | **Status**: Approved |
| `ATP-HV-ENV-001` | `REQ-HV-ENV-001` | ISO 16750-2 code A operation, 18 V / 60 min overvoltage and load-dump reset leave safe state intact. | ISO 16750-2 lab + supply-dip HIL | **Status**: Approved |
| `ATP-HV-ENV-002` | `REQ-HV-ENV-002` | UN R10 07-series immunity causes no spurious contactor opening and no missed precursor detection. | EMC chamber test | **Status**: Approved |
| `ATP-HV-ENV-003` | `REQ-HV-ENV-003` | Coolant flow reaches the calibrated window *(study-specific 1.5–3.5 L/min)*; pump stall and overtemperature trigger the specified derate and Dem event. | Thermal chamber + coolant-loss HIL | **Status**: Approved |
| `ATP-HV-ENV-004` | `REQ-HV-ENV-004` | 12 V critical rail stays within the contactor-hold and supervisor window during shedding transients *(illustrative budget)*. | Load-shed and voltage-dip HIL | **Status**: Approved |

---

## 6. Hazard Analysis (`HAZ-HV-*`)

ASIL ratings are *(illustrative pending OEM HARA)*; ISO 26262-3 excludes direct shock/fire/smoke hazards unless caused by malfunctioning E/E behaviour, hence the paired ISO 6469-3 and UN R100 controls.

| ID | Hazard / failure mode | Cause | Effect | ASIL *(illustrative)* | Safety mechanism / requirement | Verification |
|---|---|---|---|---|---|---|
| `HAZ-HV-01` | Undetected cell thermal-runaway precursor | CMU sensor drift, daisy-chain loss, threshold mis-calibration | Uncontrolled propagation, cabin smoke | ASIL-D | `REQ-HV-FUN-001`, `REQ-HV-FUN-002`, `REQ-HV-IF-002`, UN R100 6.15.1.1 | HIL ramp, calibration audit |
| `HAZ-HV-02` | Delayed or absent torque derate | E2E corruption, stale BMS limit, scheduler overrun | HV energy release while cell unsafe | ASIL-D | `REQ-HV-FUN-004`, `REQ-HV-PERF-001`, `REQ-HV-SEC-001` | HIL timing, E2E injection |
| `HAZ-HV-03` | Contactor fails to open on confirmed event | Welded contact, driver fault, supply loss | Sustained HV output and shock/fire risk | ASIL-D | `REQ-HV-FUN-007`, `REQ-HV-IF-003`, `REQ-HV-SAF-003` | HV bench dual-fault |
| `HAZ-HV-04` | Unintended contactor closure during event | Software fault, HVIL bypass, stale command | HV energisation of unsafe pack | ASIL-D | `REQ-HV-IF-003`, `REQ-HV-SAF-006` | HVIL/welded bench |
| `HAZ-HV-05` | Loss of braking deceleration on regen inhibition | BBW friction-fill failure, E2E loss | Crash risk during emergency stop | ASIL-D | `REQ-HV-FUN-005`, `REQ-HV-SAF-004` | Brake HIL |
| `HAZ-HV-06` | Insufficient driver egress warning time | Warning suppressed by HPC or cluster fault | Occupant exposure to fire/smoke | ASIL-D | `REQ-HV-PERF-003`, `REQ-HV-SAF-005`, `REQ-HV-SAF-006` | UN R100 evidence + tell-tale test |
| `HAZ-HV-07` | Isolation resistance below regulatory limit | Coolant ingress, chafe, moisture | Electric shock | ASIL-D | `REQ-HV-IF-003`, ISO 6469-3 6.3.2.2, UN R100 5.1.3.1 | Isolation bench, HIL |
| `HAZ-HV-08` | Common-cause failure of BMS and supervisor | Shared supply, clock, CAN transceiver or software | Violation of decomposed ASIL-D goal | ASIL-D | `REQ-HV-SAF-002`, `REQ-HV-SAF-003`, ISO 26262-9 5.4.3 | DFA + independent power-cut |
| `HAZ-HV-09` | Cooling request lost or cabin loop starves battery | Valve contention, pump stall, SOME/IP loss | Accelerated thermal propagation | ASIL-D / ASIL-B | `REQ-HV-FUN-006`, `REQ-HV-ENV-003` | Thermal-loop HIL |
| `HAZ-HV-10` | 12 V collapse during contactor opening | DCDC dropout, eFuse over-shed | Supervisor or brake ECU reset | ASIL-D | `REQ-HV-ENV-001`, `REQ-HV-ENV-004` | Supply-dip HIL |
| `HAZ-HV-11` | Unauthorised diagnostic clearing of lockout or derate | `0x27`/`0x29` bypass, DoIP without TLS | Unsafe re-energisation | SEC / ASIL-D | `REQ-HV-SEC-002`, `REQ-HV-SEC-004`, `REQ-HV-DIA-005` | Penetration + UDS negative test |
| `HAZ-HV-12` | Charging continues into thermal event | EVCC session not aborted, CP duty stuck | External HV feed into unsafe pack | ASIL-D / SEC | `REQ-HV-FUN-006`, `REQ-HV-SEC-003` | EVCC/SECC HIL |
| `HAZ-HV-13` | Wrong variant calibration applied | NvM CRC fault, mismatched cell map | Undetected overtemperature or nuisance trip | ASIL-D | `REQ-HV-CFG-001`, `REQ-HV-CFG-002` | NvM corruption test |
| `HAZ-HV-14` | EMC-induced spurious precursor or missed threshold | Radiated immunity 20–6000 MHz | Nuisance isolation or missed detection | ASIL-D | `REQ-HV-ENV-002` | UN R10 chamber test |

---

## 7. V-Model Status Gates and Implements Directives

`spec-kit-v-model` v0.7.2 requires `**Status**: Approved` on each gated work product and explicit `Implements:` directives linking downstream artefacts to upstream IDs. All gates in this feature set are Approved subject to the calibration ledger in Section 8.

| Gate | Work product | Implements directive (excerpt) | Status |
|---|---|---|---|
| SYS.1 | [plan.md](./plan.md) §SYS.1 | `<!-- Implements: REQ-HV-SAF-001, REQ-HV-SAF-005, REQ-HV-PERF-003, HAZ-HV-01, HAZ-HV-06 -->` | **Status**: Approved |
| SYS.2 | [plan.md](./plan.md) §SYS.2 | `<!-- Implements: REQ-HV-FUN-004, REQ-HV-SAF-002, REQ-HV-SAF-006, HAZ-HV-02, HAZ-HV-08 -->` | **Status**: Approved |
| HWE | [plan.md](./plan.md) §HWE | `<!-- Implements: REQ-HV-ENV-001, REQ-HV-ENV-002, REQ-HV-IF-003, REQ-HV-SAF-003 -->` | **Status**: Approved |
| SWE.1–SWE.4 | [design.md](./design.md) | `<!-- Implements: REQ-HV-FUN-001, REQ-HV-IF-002, REQ-HV-DIA-003, MOD-HV-001 .. MOD-HV-006 -->` | **Status**: Approved |
| Acceptance | §5 `ATP-HV-*` | `<!-- Implements: REQ-HV-FUN-001 .. REQ-HV-ENV-004, SCN-HV-001-A .. SCN-HV-016-A -->` | **Status**: Approved |

---

## 8. Open Calibration Ledger and Reality Cross-Check

1. **OEM HARA and FTTI:** all ASIL D allocations, FTTI values (*illustrative: <= 20 ms*), guard interval (*illustrative: >= 5 ms*) and debounce counters require HARA and timing analysis on the selected HV architecture.
2. **UN R100 thermal-propagation validation:** warning trigger parameters required by paragraph 6.15.1.1 must be fixed from cell-chemistry and pack test data, and verified by Annex 9K physical testing or paragraph 6.15.4 risk-management analysis; the 5-minute egress criterion is normative, the sensor thresholds are not.
3. **ASIL decomposition evidence:** `ASIL B(D) + ASIL B(D)` is an *(illustrative)* ISO 26262-9 Table 1 choice; DFA independence of `ECU-PT-BMS` versus `ECU-SY-SAFE` + `ECU-PT-HV-JB` and hardware metrics at parent ASIL D must be demonstrated.
4. **UDS authorization policy:** `0x29` role bitmaps, `0x27` legacy level retention, DoIP TLS port enablement *(assumption)* and generic NRC configuration must be agreed with the diagnostics authority; AUTOSAR Dcm `0x29` covers PKI certificate sub-functions and excludes ACR challenge-response without a custom callout.
5. **Numeric DTCs and DIDs:** all `DTC-HV-*` identifiers are symbolic placeholders; OEM numeric allocation and freeze-frame layout are open.
6. **Coolant and 12 V envelope:** battery-loop flow window is study-specific, not universal; 12 V critical-rail hold voltage and eFuse shed order require load survey and selective-coordination analysis.

**Reality cross-check:** ISO 26262-9 Table 1 permits the chosen decomposition only with DFA independence evidence; UN R100 05 series and ISO 6469-3 fix the 5-minute warning margin and isolation/energization limits, while all precursor sensor thresholds remain OEM calibration; AUTOSAR R24-11 Dcm supports both `0x29` PKI Authentication and `0x27` SecurityAccess simultaneously with role-based service gating and Dem/FiM inhibition. Full evidence table: [level-chain.md](./level-chain.md) `## Reality Cross-Check` and [D6 web evidence](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md).

---

## 9. References

1. UN Regulation No. 100, 05 series of amendments (EUR-Lex 2026/1695), paragraphs 5.1.3, 5.2.3, 6.15, 6.15.1, 6.15.1.1, 6.15.3.4 — https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng — accessed 2026-12-26.
2. ISO 6469-3:2021, Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety, clauses 6.3.2, 6.3.4, 10.3, 10.4 — https://www.iso.org/standard/81746.html — accessed 2026-12-26; clause preview https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021 — accessed 2026-12-26.
3. ISO 26262:2018 (Parts 2–9), especially Part 3 clause 6 and Part 9 clause 5.4.9 / Table 1 / Figure 2 — https://www.iso.org/publication/PUB200262.html — accessed 2026-12-26; Part 9 preview https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf — accessed 2026-12-26; Table 1 summary https://community.infineon.com/t5/Knowledge-Base-Articles/ASIL-decomposition-ISO-26262/ta-p/852405 — accessed 2026-12-26.
4. ISO 15118-20:2022, `[V2G20-1231]`, `[V2G20-1264]`, `[V2G20-2362]`, `[V2G20-2359]` — https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf — accessed 2026-12-26; CharIN TLS implementation guide — https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf — accessed 2026-12-26.
5. AUTOSAR CP R24-11, Specification of Diagnostic Communication Manager (`SWS_Dcm_01559`, `SWS_Dcm_01522`, `SWS_Dcm_01560`, `SWS_Dcm_00252`, `SWS_Dcm_00217`) — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf — accessed 2026-12-26.
6. AUTOSAR CP R24-11, Specification of Diagnostic Event Manager (`SWS_Dem_00029`, `SWS_Dem_01325`) — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf — accessed 2026-12-26; Function Inhibition Manager (`SWS_Fim_00100`) — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf — accessed 2026-12-26.
7. ISO 14229-1:2020 UDS (including `0x29` Authentication) — https://www.iso.org/standard/72439.html — accessed 2026-12-26; ISO 13400-2:2025 DoIP — https://www.iso.org/standard/87961.html — accessed 2026-12-26.
8. UN Regulation No. 10, 07 series (EUR-Lex 2026/2583), EMC immunity — https://eur-lex.europa.eu/eli/reg/2026/2583/oj — accessed 2026-12-26.
9. ISO 16750-2:2023, Road vehicles — Environmental conditions and electrical testing — Part 2: Electrical loads, code A and load dump — https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf — accessed 2026-12-26.
10. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
11. Battery coolant-loop flow and heat-pump study — https://www.sciencedirect.com/science/article/pii/S0017931024009955 — accessed 2026-12-26; HV precharge 5τ and contactor design — https://www.ti.com/lit/an/sdaa145a/sdaa145a.pdf — accessed 2026-12-26; https://www.tdk-electronics.tdk.com/download/3271302/ea1a98b84df0f5f1ecdcc8929de55e53/high-voltage-contactors-an.pdf — accessed 2026-12-26.
