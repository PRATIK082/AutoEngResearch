# ECU-EN-DCDC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-dcdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-dcdc.md).

## 3. Mandatory requirement catalogue (all 8 types)

Columns follow `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` §2. Verification artefacts map to Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-FUN-001` | SYS.1 / SWE.1 | The converter shall convert HV DC to a regulated 12 V rail and supply `PWR-LV-CRITICAL` whenever HV is available and no inhibit is latched. | Primary LV supply and startability | ASIL-D *(illustrative)* / P0 | [D6 domain](../domains/06-energy-charging-thermal.md) `REQ-EN-FUN-001..004`; `UC-EN-007`; `ECU-EN-DCDC` | HIL steady-state and transient load sweep (`STP-EN-SYS2-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-FUN-002` | SWE.1 / SWE.3 | `SWC-EN-DCDC-REG` shall execute a bounded soft-start ramp from 0 to target LV voltage with inrush current limiting before entering closed-loop regulation. | Avoid LV collapse and eFuse nuisance trips | ASIL-D *(illustrative)* / P0 | `REQ-EN-DCDC-FUN-001`; `MOD-EN-DCDC-REG` | Unit ramp and inrush test (`UTP-EN-SWE3-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-FUN-003` | SYS.2 / SWE.1 | `SWC-EN-DCDC-PROT` shall process `power_mode`, `shed_level` and limp-home ceilings and command a controlled derate or standby transition without dropping critical loads. | Power-mode and thermal coordination | ASIL-B / ASIL-D *(illustrative)* / P0 | `REQ-EN-FUN-004`, `REQ-EN-SAF-004`; `ECU-EN-PWR`, `ECU-EN-EFUSE` | HIL mode-transition matrix (`ITP-EN-SWE2-DCDC`) | `SCN-EN-PWR-009`, `SCN-EN-THM-010` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-PER-001` | SWE.1 / SWE.2 | Voltage/current control runnables shall execute at 1 ms *(illustrative)* with WCET <= 400 us *(illustrative)* on the dedicated core. | Deterministic regulation under load steps | ASIL-D *(illustrative)* / P0 | `REQ-EN-PER-002`; `ARCH-EN-SW-DCDC` | WCET measurement and scheduling trace (`ITP-EN-SWE2-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-PER-002` | SYS.2 / HWE | Isolation/plausibility detection plus local gate-driver disable shall complete within FTTI < 20 ms *(illustrative)* without Ethernet or HPC involvement. | G1 hard real-time safety loop | ASIL-D *(illustrative)* / P0 | `REQ-EN-PER-001`, `REQ-EN-SAF-001`; [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) accessed 2026-12-26 | HIL fault-injection timing capture (`STP-EN-SYS2-DCDC`) | `SCN-EN-TRM-011` |
| `REQ-EN-DCDC-PER-003` | SWE.1 / SWE.2 | CAN FD safety-relevant signals shall be supervised with a timeout <= 50 ms *(illustrative)*; E2E check and safe-state fallback shall complete within one control period *(illustrative)*. | Stale-command protection on LV arbitration | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR CP E2E Library](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E corruption and bus-loss injection (`ITP-EN-SWE2-DCDC`) | `SCN-EN-PWR-009` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent sustained unintended LV overvoltage, LV bus collapse of `PWR-LV-CRITICAL`, and HV-to-LV barrier breach; safe state = gate-driver disable with battery-backed critical rail and hard-wired HV shutdown request on isolation fault. | HARA: loss of braking/steering/egress, electric shock | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) accessed 2026-12-26; `REQ-EN-SAF-001`, `REQ-EN-SAF-004` | FTA/FFI + dual-fault HIL injection (`ATP-EN-SYS1-DCDC`, `STP-EN-SYS2-DCDC`) | `SCN-EN-LV-007`, `SCN-EN-TRM-011` |
| `REQ-EN-DCDC-SAF-002` | SYS.2 / HWE | The isolated stage and independent monitor shall use dual-inverted safety-enable storage (`enable_a` / `enable_b`) and hardware gate-off so a single stuck bit or monitor fault cannot enable the power stage. | Random hardware fault control, FFI | ASIL-D *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26; `REQ-EN-SAF-004` | Fault-injection unit/HIL test (`UTP-EN-SWE4-DCDC`, `STP-EN-HWE-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-SAF-003` | SWE.1 / SWE.3 | `SWC-EN-DCDC-LIM` shall verify HV/LV isolation resistance against >= 100 Ohm/V DC of working voltage and inhibit gate enable when below limit or when HVIL is open. | UN R100 electrical safety boundary | ASIL-D *(illustrative)* / P0 | [UN R100 05 series](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) para 5.1.3.1 accessed 2026-12-26; `REQ-EN-ENV-002` | Isolation resistor injection bench and HIL (`STP-EN-HWE-DCDC`) | `SCN-EN-TRM-011` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-SEC-001` | SYS.2 / SWE.1 | Safety-relevant CAN FD PDUs from and to `ECU-EN-DCDC` shall carry SecOC MAC with freshness counter; failed authentication shall be reported to Dem and treated as untrusted data. | Prevent spoofed LV setpoints or false shed commands | SEC / ASIL-D *(illustrative)* / P0 | [AUTOSAR CP SecOC SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) accessed 2026-12-26; `REQ-EN-SEC-003` | SecOC negative test and fuzzing (`ITP-EN-SWE2-DCDC`) | `SCN-EN-PWR-009` |
| `REQ-EN-DCDC-SEC-002` | SWE.1 / SWE.2 | Diagnostic write services (`0x2E` calibration, `0x31` routine control) shall require UDS `0x29` Authentication or `0x27` SecurityAccess with HSM-backed challenge-response; no private key material shall be exposed via DID reads. | Protect calibration integrity and diagnostic privilege | SEC / P0 | [AUTOSAR CP Dcm SWS](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) accessed 2026-12-26; `REQ-EN-SEC-003`; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 | Diagnostic auth negative test (`ITP-EN-SWE2-DCDC`) | `SCN-EN-PWR-009` |
| `REQ-EN-DCDC-SEC-003` | SWE.1 / SWE.2 | OTA staging of converter firmware and calibration shall use A/B slots with signature verification and rollback on boot failure; a downgraded or CRC-invalid calibration shall inhibit gate enable. | UN R156 SUMS safe update and anti-rollback | SEC / ASIL-B *(illustrative)* / P1 | `REQ-EN-SEC-004`, `REQ-EN-CFG-004` | OTA fault-injection campaign (`STP-EN-SYS2-DCDC`) | `SCN-EN-PWR-009` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-DIA-001` | SWE.1 / SWE.3 | The ECU shall report latched faults to Dem with UDS `0x19` ReadDTCInformation, freeze frame (HV/LV voltage, current, temperature, power mode) and fault-counter/debounce status. | Field diagnosability and safety evidence | ASIL-B *(illustrative)* / P0 | [AUTOSAR CP Dem SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26; `REQ-EN-DIA-001` | UDS `0x19` bench test (`ITP-EN-SWE2-DCDC`) | `SCN-EN-LV-007`, `SCN-EN-TRM-011` |
| `REQ-EN-DCDC-DIA-002` | SWE.1 / SWE.2 | DoIP/CAN diagnostic access shall expose `0x22` DID reads for `lv_bus_v`, `dcdc_i`, `hv_dc_v`, `dcdc_mode`, `iso_res_ohm_per_v`, `lv_critical_ok` and `0x31` RID for soft-start self-test and isolation measurement. | Workshop and end-of-line validation | QM / P1 | `REQ-EN-DIA-002`; [D6 domain](../domains/06-energy-charging-thermal.md) §6 | DID/RID conformance test (`STP-EN-SYS2-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-DIA-003` | SWE.1 / SWE.3 | The ECU shall distinguish short-circuit latch-off, overtemperature trip, E2E/SecOC failure and soft-start timeout in separate DTCs with a per-event occurrence counter. | Root-cause isolation across shared LV rail | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-DIA-004`; `DTC-EN-DCDC-01..11` (Section 7) | Channel-level injected fault test (`UTP-EN-SWE3-DCDC`) | `SCN-EN-THM-010` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-CFG-001` | DOM / SYS.2 | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall select converter rating, LV nominal bus (12 V or optional 24 V *(assumption)*), derate map and eFuse coordination table from authenticated config items. | Vehicle-variant energy architecture | QM / P1 | `REQ-EN-CFG-001..003`; [vehicle variants](../../01b-vehicle-variants/README.md) | Variant matrix build and HIL smoke test (`STP-EN-SYS2-DCDC`) | `SCN-EN-LV-007`, `SCN-EN-V2L-005` |
| `REQ-EN-DCDC-CFG-002` | SWE.1 / SWE.2 | Variant coding and control calibration shall be stored with CRC and monotonic version; invalid, mismatched or downgraded calibration shall inhibit gate enable and set `DTC-EN-DCDC-09` *(illustrative)*. | Prevent unsafe calibration after OTA or service replacement | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004`, `REQ-EN-DCDC-SEC-003` | Calibration corruption injection (`UTP-EN-SWE4-DCDC`) | `SCN-EN-PWR-009` |
| `REQ-EN-DCDC-CFG-003` | SYS.2 / HWE | Hardware strapping or authenticated config shall select the HV input class (400 V / 800 V *(assumption)*) and reinforced isolation component set for the target variant. | Prevent overvoltage of HV-side devices | ASIL-D *(illustrative)* / P0 | [UN R100 05 series](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) accessed 2026-12-26; `ARCH-EN-HW-001` | Config/strapping mismatch bench test (`STP-EN-HWE-DCDC`) | `SCN-EN-LV-007` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-IF-001` | SYS.2 / SWE.2 | CAN FD signals `lv_bus_v`, `dcdc_i`, `hv_dc_v`, `dcdc_mode`, `lv_critical_ok`, `shed_level`, `iso_res_ohm_per_v` shall carry E2E CRC + sequence counter and timeout supervision *(illustrative)*. | Detect corrupted or stale safety-relevant signals | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR CP E2EXf SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) accessed 2026-12-26 | E2E error-injection bus test (`ITP-EN-SWE2-DCDC`) | `SCN-EN-LV-007`, `SCN-EN-PWR-009` |
| `REQ-EN-DCDC-IF-002` | SYS.2 / HWE | Hardware interfaces shall include HV DC+ / DC- sense, HVIL loop, LV battery and distribution terminals, GND reference, coolant-temp input and hard-wired gate-off/status lines to `ECU-SY-SAFE`. | Physical power and safety handoff | ASIL-D *(illustrative)* / P0 | `ARCH-EN-HW-001`; `REQ-EN-IF-001` | Pin-level HIL and isolation bench (`STP-EN-HWE-DCDC`) | `SCN-EN-TRM-011` |
| `REQ-EN-DCDC-IF-003` | SYS.2 / SWE.2 | `ECU-EN-DCDC` shall consume SOME/IP `PowerMode` and `ThermalCeiling` advisories from `ECU-EN-PWR` / `ECU-EN-TSUP` via the zonal gateway with signal-to-service translation and local plausibility bounds. | Zonal-to-HPC middleware interoperability | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-003`; [D6 domain](../domains/06-energy-charging-thermal.md) §3.7 | SOME/IP-SD and translator conformance (`ITP-EN-SWE2-DCDC`) | `SCN-EN-PWR-009`, `SCN-EN-THM-010` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-ENV-001` | HWE / SYS.2 | LV control electronics shall withstand ISO 16750-2 DC supply Code A 6–16 V, transient overvoltage 18 V / 400 ms and load-dump test pulses 4.6.4 without uncontrolled reset of HV gate drivers or loss of `PWR-LV-CRITICAL`. | Automotive electrical transient robustness | ASIL-B / ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) accessed 2026-12-26; `REQ-EN-ENV-002` | Transient generator bench (`STP-EN-HWE-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-ENV-002` | HWE / SYS.2 | The converter shall satisfy UN R10 conducted and radiated emission and immunity requirements in drive and charging modes, with switching-frequency spread or filter margin *(assumption)*. | Type-approval EMC | QM / ASIL-D *(illustrative)* / P0 | [UN R10](https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf) accessed 2026-12-26; `REQ-EN-ENV-001` | UN R10 EMC chamber test (`STP-EN-HWE-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-ENV-003` | HWE / SYS.2 | The isolated HV-LV barrier shall maintain >= 100 Ohm/V DC isolation resistance to electrical chassis over life, with periodic or continuous monitoring and driver warning when below limit. | Electric-shock protection | ASIL-D *(illustrative)* / P0 | [UN R100 05 series](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) para 5.1.3.1 accessed 2026-12-26; [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) accessed 2026-12-26 | Isolation measurement per UN R100 Annex 5A (`STP-EN-HWE-DCDC`) | `SCN-EN-TRM-011` |
| `REQ-EN-DCDC-ENV-004` | HWE | Hardware shall meet ISO 16750-4 climatic loads for its mounting location (underbody / HV bay), including low/high-temperature storage and thermal shock *(assumption)*. | Environmental qualification by installation site | QM / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-004` | Climatic chamber qualification (`STP-EN-HWE-DCDC`) | `SCN-EN-THM-010` |

---
