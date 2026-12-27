# ECU-EN-REGEN Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-regen.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-regen.md).

## 3. Mandatory Requirement Catalogue (All 8 Types)

Each row uses the 8-column format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical D6 IDs in `../domains/06-energy-charging-thermal.md`. Verification artefacts are defined in Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-REGEN` shall compute `regen_torque_req` bounded by `min(BMS_charge_acceptance, cell_temperature_derate, motor_speed_torque_limit, ESC_stability_limit)` and publish an E2E-protected CAN FD command to `ECU-PT-MCU` together with a friction-blend allocation to `ECU-CH-EBCM`. | Prevent cell overcharge and loss of braking stability during recuperation | ASIL-D *(illustrative)* / P0 | [EUR-Lex 2026/502](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502) paras 5.2.7, 5.2.18 accessed 2026-12-26; `REQ-EN-FUN-003`, `REQ-EN-SAF-002` | `ATP-REG-SYS1`, `STP-REG-SYS2` HIL envelope sweep | `UC-REG-001`, `UC-REG-004` |
| `REQ-REG-FUN-002` | SYS.2 / SWE.1 | For Category B blending the arbiter shall automatically compensate variations in regenerative torque by varying the phasing relationship with friction braking such that total braking force remains related to driver demand and acts on all wheels; for Category A the regenerative function shall be activated only by reduction of acceleration demand or neutral position. | UN R13-H Category A/B compliance | ASIL-D *(illustrative)* / P0 | [EUR-Lex 2026/502](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502) paras 5.2.7, 5.2.18.1.1 accessed 2026-12-26; `UC-EN-008` | `STP-REG-SYS2` brake-distribution HIL + vehicle dynamic test | `UC-REG-001`, `UC-REG-002` |
| `REQ-REG-FUN-003` | SYS.2 / SWE.1 | On ABS/ESC intervention the arbiter shall remove or reduce regenerative torque and command closed-loop friction fill so driver deceleration demand is maintained without wheel lock. | ABS override of regenerative torque | ASIL-D *(illustrative)* / P0 | [UNECE R13-H Amendment 5](https://unece.org/sites/default/files/2025-03/R013Hr4am5e.pdf), [TRL regenerative braking investigation](https://www.trl.co.uk/uploads/trl/documents/PPR582.pdf) accessed 2026-12-26; `REQ-EN-SAF-002` | `STP-REG-SYS2` low-mu / mu-split HIL | `UC-REG-003` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-PER-001` | SYS.2 / HWE | Zero regenerative torque plus friction takeover shall complete within FTTI < 20 ms *(illustrative)* of E2E loss, BMS envelope violation or ABS/ESC override, with no Ethernet or HPC dependency. | G1 hard real-time braking safety loop | ASIL-D *(illustrative)* / P0 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) G1; `REQ-EN-PER-001`, `REQ-EN-SAF-002` | `STP-REG-SYS2` HIL fault-injection timing | `UC-REG-003`, `UC-REG-005` |
| `REQ-REG-PER-002` | SWE.1 / SWE.2 | Envelope and blend runnables shall execute at 10 ms *(illustrative)* with WCET <= 400 us *(illustrative)* on the VCU safety core; E2E timeout supervision *(illustrative 50 ms)* shall trigger zero-torque fallback. | Deterministic torque envelope control | ASIL-D *(illustrative)* / P0 | `REQ-EN-PER-002` | `ITP-REG-SWE2` scheduling trace + WCET | `UC-REG-001`, `UC-REG-005` |
| `REQ-REG-PER-003` | SYS.2 / SWE.1 | Regenerative braking operation shall not be adversely affected by magnetic or electric fields, and brake-lamp activation by regenerative deceleration shall follow the applicable UN R13-H deceleration bands *(calibrated to current text)*. | UN R13-H 5.2.18.4 and 5.2.22.2 | ASIL-B *(illustrative)* / P1 | [EUR-Lex 2026/502](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502), [UNECE R13-H Amendment 4](https://unece.org/sites/default/files/2023-05/R013hr4am4e.pdf) accessed 2026-12-26 | `STP-REG-HWE` field immunity + lamp logic test | `UC-REG-002` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent unintended regenerative torque causing cell overcharge or vehicle instability; safe state = zero regenerative torque with friction-brake compensation and driver warning on persistent loss. | HARA: overcharge, thermal runaway precursor, loss of stability | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [EUR-Lex 2026/502](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502) accessed 2026-12-26; `HAZ-EN-001`, `REQ-EN-SAF-002` | `ATP-REG-SYS1`, `STP-REG-SYS2`, `UTP-REG-SWE4` | `UC-REG-003`, `UC-REG-004` |
| `REQ-REG-SAF-002` | SYS.2 / SWE.1 | Safety-relevant CAN FD signals (`regen_torque_req`, `bms_charge_limit`, `cell_t_max`, `stability_slip_limit`, `brake_blend`, `motor_torque_actual`) shall carry E2E CRC + sequence counter with timeout supervision and default to zero regen with friction fill on E2E loss. | Detect corrupted, stale or replayed torque commands | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`, `REQ-EN-SAF-002` | `ITP-REG-SWE2` E2E corruption injection | `UC-REG-005` |
| `REQ-REG-SAF-003` | SWE.1 / SWE.3 | Regenerative torque command shall use dual-channel plausibility against `ECU-PT-MCU` torque feedback and an independent brake-supplier torque ceiling; mismatch latches zero-regime safe state. | Independent monitor and FFI with brake/propulsion safety cases | ASIL-D *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) accessed 2026-12-26; `MOD-EN-REG-ENV` | `UTP-REG-SWE3`, `UTP-REG-SWE4` fault injection | `UC-REG-005` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-SEC-001` | SYS.2 / SWE.1 | Safety-relevant torque and blend CAN FD PDUs shall be SecOC-authenticated with freshness counters; spoofed `bms_charge_limit` or `stability_slip_limit` frames shall be discarded with zero-regime fallback on repeated loss. | Protect command integrity against torque manipulation | SEC / ASIL-D *(illustrative)* / P0 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26; `REQ-EN-SEC-003` | `ITP-REG-SWE2` SecOC fuzzing | `UC-REG-005` |
| `REQ-REG-SEC-002` | SYS.2 / SWE.2 | Diagnostic privilege elevation for regen map rewrite shall use UDS `0x29` Authentication with HSM-backed challenge-response (distinct from legacy `0x27` SecurityAccess); OTA updates shall be A/B staged with signature verification and rollback per UN R156 01 series. | Diagnostic privilege boundary and safe update | SEC / P1 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 2; `REQ-EN-SEC-004` | `ITP-REG-SWE2` `0x29` + OTA fault injection | `UC-REG-006` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-DIA-001` | SWE.1 / SWE.3 | The arbiter shall report latched faults to Dem with UDS `0x19` ReadDTCInformation, freeze frame (vehicle speed, demanded deceleration, α blend, regen torque, BMS charge limit, slip flag) and debounce/fault-counter status. | Field diagnosability and brake-case evidence | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-DIA-001` | `ITP-REG-SWE2` UDS `0x19` bench | `UC-REG-003`, `UC-REG-005` |
| `REQ-REG-DIA-002` | SWE.1 / SWE.2 | DoIP access shall expose `0x22` DID reads (`regen_torque_req`, `brake_blend_alpha`, `bms_charge_limit`, `motor_torque_actual`) and `0x31` RoutineControl for blend plausibility self-test, gated by `0x29` Authentication and standstill/contactors-open precondition (NRC `0x22` otherwise). | Workshop and end-of-line validation without unsafe torque release | QM / P2 | `REQ-EN-DIA-002` | `ITP-REG-SWE2` DID/RID conformance | `UC-REG-006` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-CFG-001` | DOM / SYS.2 | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall enable `ECU-EN-REGEN` with variant-specific α blend schedule, GVW-dependent torque ceiling and low-speed fade map *(assumption)*. | Vehicle-line brake and battery differentiation | QM / P1 | [Vehicle variants](../../01b-vehicle-variants/README.md); `REQ-EN-CFG-001..003` | `ATP-REG-DOM` variant matrix | `UC-REG-001` |
| `REQ-REG-CFG-002` | SWE.1 / SWE.2 | Variant coding and α blend maps shall be stored as authenticated config items with CRC and monotonic version; invalid or downgraded calibration shall force zero regen torque and friction-only braking. | Prevent unsafe calibration mismatch after OTA or service replacement | ASIL-D *(illustrative)* / P0 | `REQ-EN-CFG-004` | `UTP-REG-SWE3` config corruption injection | `UC-REG-006` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-IF-001` | SYS.2 / SWE.2 | CAN FD safety signals `regen_torque_req`, `brake_blend`, `bms_charge_limit`, `cell_t_max`, `stability_slip_limit`, `motor_torque_actual` shall carry E2E CRC + sequence counter with timeout supervision *(illustrative 10–50 ms cycle)* and SecOC MAC on safety-relevant PDUs. | Detect corrupted or stale bus data across brake and propulsion domains | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002` | `ITP-REG-SWE2` bus fault injection | `UC-REG-001`, `UC-REG-005` |
| `REQ-REG-IF-002` | SYS.2 / SWE.2 | `ECU-EN-TSUP` advisory thermal ceilings shall cross the G3→G1 boundary via SOME/IP-to-signal translation with range and freshness checks; the G1 arbiter shall retain a local fallback ceiling if G3 supervision is lost. | Zonal-to-HPC middleware interoperability and FFI | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-003`, `REQ-EN-FUN-003` | `ITP-REG-SWE2` translator conformance + G3 loss test | `UC-REG-004` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-ENV-001` | HWE / SYS.2 | Regenerative braking function shall satisfy UN R10 emission/immunity limits and UN R13-H 5.2.18.4 immunity to magnetic and electric fields so braking performance is not adversely affected. | Type-approval EMC and braking regulation | QM / ASIL-D *(illustrative)* / P0 | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), [EUR-Lex 2026/502](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502) accessed 2026-12-26; `REQ-EN-ENV-001` | `STP-REG-HWE` EMC chamber + field immunity | `UC-REG-003` |
| `REQ-REG-ENV-002` | HWE | 12 V VCU supply shall withstand ISO 16750-2 pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b (load dump) without loss of the zero-torque / friction-fill path or `PWR-LV-CRITICAL`. | Automotive transient robustness | ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; `REQ-EN-ENV-002` | `STP-REG-HWE` transient pulse bench | `UC-REG-005` |
| `REQ-REG-ENV-003` | HWE / SYS.2 | VCU hardware shall meet ISO 16750-4 climatic loads for its mounting zone *(assumption)* and derive torque derate from cell and inverter temperatures with coolant plausibility from `ECU-EN-COOLP`. | Thermal derate and environmental qualification | ASIL-B *(illustrative)* / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-003`, `REQ-EN-ENV-004` | `STP-REG-HWE` thermal chamber + `STP-REG-SYS2` HIL | `UC-REG-004` |

---
