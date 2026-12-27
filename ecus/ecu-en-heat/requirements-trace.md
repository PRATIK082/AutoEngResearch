# ECU-EN-HEAT Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-heat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-heat.md).

## 3. Mandatory Requirement Catalogue (All 8 Types)

Each row uses the 8-column format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical D6 IDs in `../domains/06-energy-charging-thermal.md`. Verification artefacts are defined in Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-HEAT` on `ZCU-FR` shall own the refrigerant compressor inverter and execute electric compressor speed/torque control, EXV opening and heat-pump mode scheduling from bounded `ECU-EN-TSUP` mode/derate ceilings and local refrigerant pressure/temperature measurements. | Single inverter authority and deterministic ITMS control | ASIL-B *(illustrative)* / P0 | [R290 ITMS experiment](https://www.mdpi.com/1996-1073/18/4/802), [SAE R290 HP module](https://saemobilus.sae.org/papers/r290-hp-module-electric-vehicles-2024-37-0031) accessed 2026-12-26; `REQ-EN-FUN-003`, `UC-EN-010` | `ATP-HEAT-SYS1`, `STP-HEAT-SYS2` refrigerant loop HIL | `UC-HEAT-001`, `UC-HEAT-002` |
| `REQ-HEAT-FUN-002` | SYS.2 / SWE.1 | On loss of `ECU-EN-TSUP` G3 supervision, `ECU-EN-HEAT` shall enter a local safe cooling mode with bounded compressor speed and EXV position using last valid coolant-flow and cell-temperature evidence, without waiting for HPC recovery. | Local actuator fallback for multi-port valve contention | ASIL-B *(illustrative)* / P1 | [D6 web evidence §2.6 and §5 G-D6-07](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26; `REQ-EN-FUN-003` | `STP-HEAT-SYS2` G3 loss HIL | `UC-HEAT-004` |
| `REQ-HEAT-FUN-003` | SYS.2 / SWE.1 | The heat-pump controller shall coordinate compressor speed and EXV opening to maintain superheat and discharge pressure limits across heating, cooling, dehumidify, battery-chiller and waste-heat-recovery modes. | COP and refrigerant protection | QM / ASIL-B *(illustrative)* / P1 | [R290 ITMS with 14-way valve](https://www.mdpi.com/1996-1073/17/22/5729), [CO2 heat-pump study](https://www.sciencedirect.com/science/article/pii/S0196890424002401) accessed 2026-12-26 | `ITP-HEAT-SWE2` mode/superheat simulation | `UC-HEAT-001`, `UC-HEAT-003` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-PER-001` | SYS.2 / HWE | Compressor inverter overcurrent, discharge overpressure and HV isolation faults shall disable inverter gate drive within < 20 ms *(illustrative)* via independent comparator/hardware path without Ethernet dependency. | G1 local fast inverter protection | ASIL-B *(illustrative)* / P0 | `REQ-EN-PER-001`, `REQ-EN-SAF-001` | `STP-HEAT-SYS2` + `STP-HEAT-HWE` fault-injection timing | `UC-HEAT-005` |
| `REQ-HEAT-PER-002` | SWE.1 / SWE.2 | Compressor inverter control runnable shall execute at 1 ms *(illustrative)* with WCET <= 400 us *(illustrative)*; thermal mode and EXV runnable shall execute at 50–200 ms *(illustrative)* with WCET <= 500 us *(illustrative)*. | Deterministic inverter and thermal-loop control | ASIL-B *(illustrative)* / P0 | `REQ-EN-PER-002`, [D6 web evidence §4](../web-evidence/06-energy-charging-thermal.md) | `ITP-HEAT-SWE2` scheduling trace + WCET | `UC-HEAT-001`, `UC-HEAT-003` |
| `REQ-HEAT-PER-003` | SYS.2 / SWE.1 | `ECU-EN-TSUP` mode/derate supervision timeout shall be <= 200 ms *(illustrative)* before fallback to local safe cooling; `ECU-EN-COOLP` coolant-flow plausibility shall be checked before compressor release. | Prevent valve contention and dry running | ASIL-B *(illustrative)* / P1 | `G-D6-07`; `REQ-EN-FUN-003` | `STP-HEAT-SYS2` HIL timeout injection | `UC-HEAT-004` |

### 3.3 Safety requirements (ISO 26262 / ISO 6469-3 / UN R100)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent uncontrolled compressor inverter energisation, refrigerant overpressure burst or sustained HV output when HVIL/isolation is invalid (below >= 100 ohm/V DC / >= 500 ohm/V AC), discharge pressure exceeds cut-off, coolant flow is lost, or a refrigerant leak/flammable-gas alarm is latched; safe state = inverter gate-driver disable, EXV to safe position and hard-wired HV shutdown request via `ECU-SY-SAFE`. | HARA: electric shock, overpressure, flammable refrigerant release and thermal hazard caused by E/E malfunction | ASIL-B *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), [R290 ITMS with 14-way valve](https://www.mdpi.com/1996-1073/17/22/5729) accessed 2026-12-26; `REQ-EN-SAF-001`, `HAZ-EN-001` | `ATP-HEAT-SYS1`, `STP-HEAT-SYS2`, `STP-HEAT-HWE` | `UC-HEAT-005`, `UC-HEAT-006` |
| `REQ-HEAT-SAF-002` | SYS.2 / SWE.1 | Safety-relevant CAN FD signals (`comp_rpm`, `evap_temp`, `discharge_p`, `hp_mode`, `coolant_flow`, `cell_t_max`, `derate_ceiling`) shall carry E2E CRC + sequence counter with timeout supervision *(illustrative 50–200 ms)* and default to bounded safe cooling on E2E loss. | Detect corrupted or stale cross-loop commands | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-002` | `ITP-HEAT-SWE2` E2E error injection | `UC-HEAT-003`, `UC-HEAT-004` |
| `REQ-HEAT-SAF-003` | SWE.1 / SWE.3 | Compressor gate enable shall use dual-inverted safety storage with independent comparator overcurrent and discharge-pressure hard trip; software shall verify consistency before every inverter enable and latch a fault on mismatch. | Independent hardware/software safety mechanism and FFI | ASIL-B *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) accessed 2026-12-26 | `UTP-HEAT-SWE3`, `UTP-HEAT-SWE4` fault injection | `UC-HEAT-005` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-SEC-001` | SYS.2 / SWE.1 | Safety-relevant CAN FD compressor and valve PDUs shall be SecOC-authenticated with freshness counters; spoofed `derate_ceiling` or `hp_mode` frames shall be discarded with fallback to local safe cooling on repeated loss. | Protect inverter and valve command integrity | SEC / ASIL-B *(illustrative)* / P1 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26; `REQ-EN-SEC-003` | `ITP-HEAT-SWE2` SecOC fuzzing | `UC-HEAT-004` |
| `REQ-HEAT-SEC-002` | SYS.2 / SWE.2 | Diagnostic privilege elevation for refrigerant map or compressor calibration shall use UDS `0x29` Authentication with HSM-backed challenge-response (distinct from legacy `0x27` SecurityAccess); OTA updates shall use signed A/B slots with rollback per UN R156 01 series. | Diagnostic privilege boundary and safe update | SEC / P1 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 2; `REQ-EN-SEC-004` | `ITP-HEAT-SWE2` `0x29` + OTA fault injection | `UC-HEAT-007` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-DIA-001` | SWE.1 / SWE.3 | `ECU-EN-HEAT` shall report latched faults to Dem with UDS `0x19` ReadDTCInformation, freeze frame (compressor speed, inverter phase current, discharge pressure, evaporator temperature, EXV opening, coolant flow, refrigerant leak status) and fault-counter/debounce status. | Field diagnosability and safety-case evidence | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-DIA-001` | `ITP-HEAT-SWE2` UDS `0x19` bench | `UC-HEAT-005`, `UC-HEAT-006` |
| `REQ-HEAT-DIA-002` | SWE.1 / SWE.2 | DoIP access shall expose `0x22` DID reads (`comp_rpm`, `evap_temp`, `discharge_p`, `hp_mode`, `exv_pos`) and `0x31` RoutineControl for compressor inverter gate, EXV and refrigerant leak self-tests, gated by `0x29` Authentication with compressor stopped and HV contactors open (NRC `0x22` otherwise). | Workshop and end-of-line validation without unsafe inverter enable | QM / P2 | `REQ-EN-DIA-002` | `ITP-HEAT-SWE2` DID/RID conformance | `UC-HEAT-007` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-CFG-001` | DOM / SYS.2 | `VAR-CEV-001` and `VAR-PSUV-001` shall enable full heat-pump capability and `VAR-CVAN-001` basic cooling *(assumption)*; refrigerant type, charge mass, EXV set and priority map are variant-coded calibration items. | Vehicle-line thermal architecture differentiation | QM / P1 | [Vehicle variants](../../01b-vehicle-variants/README.md), [D6 web evidence §5 G-D6-07](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26; `REQ-EN-CFG-001..003` | `ATP-HEAT-DOM` variant matrix | `UC-HEAT-001` |
| `REQ-HEAT-CFG-002` | SWE.1 / SWE.2 | Variant coding shall be stored as authenticated config items with CRC and monotonic version; invalid or downgraded calibration shall inhibit compressor inverter enable and default to safe cooling. | Prevent unsafe calibration mismatch after OTA or service replacement | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004` | `UTP-HEAT-SWE3` config corruption injection | `UC-HEAT-007` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-IF-001` | SYS.2 / HWE | `ECU-EN-HEAT` shall terminate the HV DC-link feed to its compressor inverter via `ECU-PT-HV-JB`, drive the electric compressor and EXVs through local HV/LV outputs, and sample discharge pressure, evaporator temperature, superheat and refrigerant leak sensors; refrigerant charge and pressure rating shall match the selected refrigerant *(assumption)*. | Physical refrigerant and inverter integration with explicit ownership | ASIL-B *(illustrative)* / P0 | [R290 ITMS experiment](https://www.mdpi.com/1996-1073/18/4/802), [SAE R290 HP module](https://saemobilus.sae.org/papers/r290-hp-module-electric-vehicles-2024-37-0031) accessed 2026-12-26; `REQ-EN-IF-001` | `STP-HEAT-HWE` refrigerant bench + HV isolation test | `UC-HEAT-001`, `UC-HEAT-005` |
| `REQ-HEAT-IF-002` | SYS.2 / SWE.2 | CAN FD signals `comp_rpm`, `evap_temp`, `discharge_p`, `hp_mode`, `coolant_flow`, `cell_t_max`, `derate_ceiling` shall carry E2E CRC + counter with timeout supervision *(illustrative 10–200 ms cycle)* and SecOC MAC on safety-relevant PDUs; LIN connects local valves/sensors; `ZCU-FR` ↔ `HPC-CENTRAL` uses SOME/IP-to-signal translation. | Detect corrupted/stale bus data across thermal loops | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-002`, `REQ-EN-IF-003` | `ITP-HEAT-SWE2` bus fault injection | `UC-HEAT-003`, `UC-HEAT-004` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-ENV-001` | HWE / SYS.2 | Compressor inverter and `ZCU-FR` electronics shall satisfy UN R10 conducted/radiated emission and immunity limits without disturbing `PWR-LV-CRITICAL` or `ECU-EN-IBS` sensing. | Type-approval EMC for HV inverter on zonal controller | QM / P0 | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26; `REQ-EN-ENV-001` | `STP-HEAT-HWE` EMC chamber | `UC-HEAT-001` |
| `REQ-HEAT-ENV-002` | HWE | 12 V control electronics shall withstand ISO 16750-2 pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b (load dump) without uncontrolled compressor inverter enable or loss of EXV safe position. | Automotive electrical transient robustness | ASIL-B *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; `REQ-EN-ENV-002` | `STP-HEAT-HWE` transient pulse bench | `UC-HEAT-005` |
| `REQ-HEAT-ENV-003` | HWE / SYS.2 | Compressor inverter and motor shall derate on inverter/coil temperature above the calibrated ceiling *(illustrative)* and trip at overtemperature cut-off *(illustrative)*; underhood/front-zone hardware shall meet ISO 16750-4 climatic loads *(assumption)*. | Prevent inverter and compressor overheating | ASIL-B *(illustrative)* / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-003`, `REQ-EN-ENV-004` | `STP-HEAT-HWE` thermal chamber + HIL | `UC-HEAT-005` |

---
