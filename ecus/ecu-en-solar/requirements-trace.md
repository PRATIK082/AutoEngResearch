# ECU-EN-SOLAR Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-solar.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-solar.md).

## 3. Mandatory Requirement Catalogue (All 8 Types)

Each row uses the 8-column format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical D6 IDs in `../domains/06-energy-charging-thermal.md`. Verification artefacts are defined in Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-SOLAR` shall execute MPPT on roof PV strings and regulate a DC-DC converter feeding the 12 V bus with reverse-blocking, delivering power only within the `ECU-EN-IBS` LV battery charge acceptance envelope. | Harvest auxiliary energy without LV overcharge or night drain | QM / ASIL-B *(assumption)* / P1 | [VIPV roof overview](https://www.agc-automotive.com/en/products-and-solutions/pv-cells-roof), [dual-circuit PV study](https://www.mdpi.com/1996-1073/12/20/4010) accessed 2026-12-26; `REQ-EN-FUN-004`, `UC-EN-012` | `ATP-SOL-SYS1`, `STP-SOL-SYS2` PV simulator + LV battery HIL | `UC-SOL-001`, `UC-SOL-003` |
| `REQ-SOL-FUN-002` | SYS.2 / SWE.1 | On receipt of a `shed_level` from `ECU-EN-PWR`, the solar ECU shall limit or inhibit non-critical PV feed while preserving `PWR-LV-CRITICAL` and reporting `solar_available_power` to the power-mode arbiter. | Deterministic staged load shedding participation | QM / P2 | [D6 web evidence §5 G-D6-03](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26; `REQ-EN-FUN-004` | `STP-SOL-SYS2` HIL wake/sleep and shedding sequence | `UC-SOL-004` |
| `REQ-SOL-FUN-003` | SYS.2 / SWE.1 | Where the dual-circuit HV trickle option is enabled, the solar ECU shall follow a 12 V-buffer-first sequence and enable HV feed only when LV buffer charge state and `ECU-PT-BMS` HV charge acceptance are simultaneously valid *(sourced demonstrator thresholds LV > 90 %, HV < 98 %; programme calibration pending)*. | Minimise HV converter parasitic loss and prevent overcharge | QM / P2 | [VIPV HV-feed demonstration](https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516), [LCV demonstrator](https://onlinelibrary.wiley.com/doi/full/10.1002/pip.3897) accessed 2026-12-26; `UC-EN-012` | `ATP-SOL-DOM` dual-circuit interlock audit | `UC-SOL-005` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-PER-001` | SYS.2 / HWE | Hardware reverse-blocking and LV overvoltage cut-off shall operate within < 20 ms *(illustrative)* of 12 V bus overvoltage without software or CAN FD dependency. | Independent protection for `PWR-LV-CRITICAL` | ASIL-B *(assumption)* / P0 | `G-D6-03`; [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26 | `STP-SOL-HWE` injected overvoltage bench | `UC-SOL-003` |
| `REQ-SOL-PER-002` | SWE.1 / SWE.2 | MPPT runnable shall execute at 100–500 ms *(illustrative)* with WCET <= 200 us *(illustrative)* and settle after a step irradiance change within the calibrated tracking window *(illustrative)*. | Efficient harvesting under dynamic shading | QM / P2 | `REQ-EN-PER-002`, [VIPV converter topology analysis](https://ieeexplore.ieee.org/document/11131317) accessed 2026-12-26 | `ITP-SOL-SWE2` PV simulator tracking test | `UC-SOL-002` |
| `REQ-SOL-PER-003` | SYS.2 / HWE | Parked solar ECU quiescent draw shall stay below 0.02 W equivalent LV current *(assumption)* and wake-on-irradiance latency shall be < 500 ms *(illustrative)*. | Vehicle rest-state quiescent budget | QM / P2 | [D6 web evidence §4–5](../web-evidence/06-energy-charging-thermal.md); `REQ-EN-PER-004` | `STP-SOL-HWE` sleep/wake current bench | `UC-SOL-001`, `UC-SOL-004` |

### 3.3 Safety requirements (ISO 26262 / LV protection)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent reverse current from the 12 V battery into PV strings and prevent LV bus overcharge or uncontrolled HV trickle feed; safe state = PV converter gate-off, reverse-blocking latch and string isolation via `ECU-EN-EFUSE`, independent of `HPC-CENTRAL` availability. | HARA: LV overvoltage damaging critical loads, battery drain, thermal hot-spot | ASIL-B *(assumption)* on protection path, QM on MPPT / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; `HAZ-EN-001`, `REQ-EN-SAF-004` | `ATP-SOL-SYS1`, `STP-SOL-SYS2`, `STP-SOL-HWE` | `UC-SOL-003`, `UC-SOL-006` |
| `REQ-SOL-SAF-002` | SYS.2 / SWE.1 | `lv_bus_v`, `lv_soc`, `solar_v`, `solar_i` and `hv_charge_acceptance` shall carry E2E CRC + counter with timeout supervision *(illustrative 100 ms)*; loss of `ECU-EN-IBS` supervision inhibits PV converter enable. | Detect corrupted or stale LV SOC/voltage data | ASIL-B *(assumption)* / P0 | `REQ-EN-IF-002`, `REQ-EN-SAF-004` | `ITP-SOL-SWE2` E2E error injection | `UC-SOL-001`, `UC-SOL-003` |
| `REQ-SOL-SAF-003` | SWE.1 / SWE.3 | PV output enable shall use independent hardware reverse-blocking plus comparator-based LV overvoltage cut-off; software shall verify cut-off consistency before every converter enable and latch a fault on mismatch. | Independent hardware/software protection and FFI | ASIL-B *(assumption)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) accessed 2026-12-26 | `UTP-SOL-SWE3`, `UTP-SOL-SWE4` fault injection | `UC-SOL-003` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-SEC-001` | SYS.2 / SWE.1 | CAN FD PV command and status PDUs shall carry E2E protection and SecOC MAC on safety-relevant frames; spoofed `lv_soc` or `shed_level` frames shall be discarded with PV converter inhibit on repeated loss. | Protect LV energy management command integrity | SEC / ASIL-B *(assumption)* / P1 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26; `REQ-EN-SEC-003` | `ITP-SOL-SWE2` SecOC fuzzing | `UC-SOL-004` |
| `REQ-SOL-SEC-002` | SYS.2 / SWE.2 | Diagnostic privilege elevation for PV calibration or HV-trickle enable shall use UDS `0x29` Authentication with HSM-backed challenge-response (distinct from legacy `0x27` SecurityAccess); OTA updates shall use signed A/B slots with rollback per UN R156 01 series. | Diagnostic privilege boundary and safe update | SEC / P1 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 2; `REQ-EN-SEC-004` | `ITP-SOL-SWE2` `0x29` + OTA fault injection | `UC-SOL-007` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-DIA-001` | SWE.1 / SWE.3 | The solar ECU shall report latched faults to Dem with UDS `0x19` ReadDTCInformation, freeze frame (PV string voltage, PV current, MPPT duty, 12 V bus voltage, module temperature, cut-off state) and debounce/fault-counter status. | Field diagnosability and LV protection evidence | QM / ASIL-B *(assumption)* / P1 | `REQ-EN-DIA-001` | `ITP-SOL-SWE2` UDS `0x19` bench | `UC-SOL-006` |
| `REQ-SOL-DIA-002` | SWE.1 / SWE.2 | DoIP access shall expose `0x22` DID reads (`solar_v`, `solar_i`, `mppt_point`, `lv_bus_v`, `cut_off_state`) and `0x31` RoutineControl for reverse-blocking and overvoltage cut-off self-tests, gated by `0x29` Authentication and PV-string-disconnected precondition (NRC `0x22` otherwise). | Workshop and end-of-line validation without unsafe PV feed | QM / P2 | `REQ-EN-DIA-002` | `ITP-SOL-SWE2` DID/RID conformance | `UC-SOL-007` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-CFG-001` | DOM / SYS.2 | `VAR-CEV-001` and `VAR-PSUV-001` shall enable `ECU-EN-SOLAR` optionally as LV-only trickle *(assumption)*; `VAR-CVAN-001` enables fleet roof auxiliary support *(assumption)*; dual-circuit HV trickle is a separate programme-gated option. | Panel area and irradiance-dependent feature economics | QM / P2 | [Vehicle variants](../../01b-vehicle-variants/README.md), [D6 web evidence §5 G-D6-03](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26; `REQ-EN-CFG-003` | `ATP-SOL-DOM` variant matrix | `UC-SOL-001`, `UC-SOL-005` |
| `REQ-SOL-CFG-002` | SWE.1 / SWE.2 | Variant coding shall be stored as authenticated config items with CRC and monotonic version; invalid or downgraded PV calibration shall inhibit converter enable. | Prevent unsafe calibration mismatch after OTA or service replacement | ASIL-B *(assumption)* / P0 | `REQ-EN-CFG-004` | `UTP-SOL-SWE3` config corruption injection | `UC-SOL-007` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-IF-001` | SYS.2 / HWE | Roof PV strings shall terminate at the `ZCU-FL` MPPT input with reverse-blocking, string voltage/current/temperature sensing and chassis leakage detection; LV output connects to the 12 V bus through `ECU-EN-EFUSE` protection. | Safe LV electrical integration | ASIL-B *(assumption)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [dual-circuit PV study](https://www.mdpi.com/1996-1073/12/20/4010) accessed 2026-12-26; `REQ-EN-IF-001` | `STP-SOL-HWE` PV string and leakage bench | `UC-SOL-001`, `UC-SOL-006` |
| `REQ-SOL-IF-002` | SYS.2 / SWE.2 | CAN FD signals `solar_v`, `solar_i`, `mppt_point`, `solar_available_power`, `cut_off_state`, `lv_soc` shall carry E2E CRC + counter with timeout supervision *(illustrative 10–100 ms cycle)*; `ZCU-FL` ↔ `HPC-CENTRAL` `shed_level` crosses via SOME/IP-to-signal translation. | Detect corrupted or stale LV energy signals | ASIL-B *(assumption)* / P1 | `REQ-EN-IF-002`, `REQ-EN-IF-003` | `ITP-SOL-SWE2` bus fault injection | `UC-SOL-004` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-ENV-001` | HWE / SYS.2 | PV MPPT converter shall satisfy UN R10 conducted and radiated emission/immunity limits on the LV harness without disturbing `PWR-LV-CRITICAL`. | Type-approval EMC for roof electronics | QM / P0 | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26; `REQ-EN-ENV-001` | `STP-SOL-HWE` EMC chamber | `UC-SOL-001` |
| `REQ-SOL-ENV-002` | HWE | 12 V solar ECU and MPPT input shall withstand ISO 16750-2 pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b (load dump) without uncontrolled converter enable or loss of reverse-blocking. | Automotive electrical transient robustness | ASIL-B *(assumption)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; `REQ-EN-ENV-002` | `STP-SOL-HWE` transient pulse bench | `UC-SOL-003` |
| `REQ-SOL-ENV-003` | HWE / SYS.2 | PV module and MPPT power stage shall derate on module/ambient temperature above the calibrated ceiling *(illustrative)* and trip on hot-spot or chassis leakage; roof-mounted hardware shall meet ISO 16750-4 climatic loads *(assumption)*. | Prevent PV hot-spot and insulation faults | QM / ASIL-B *(assumption)* / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-003`, `REQ-EN-ENV-004` | `STP-SOL-HWE` thermal chamber + PV fault injection | `UC-SOL-006` |

---
