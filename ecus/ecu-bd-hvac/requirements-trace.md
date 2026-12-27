# ECU-BD-HVAC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hvac.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hvac.md).

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-HVAC-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `REQ-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-FN-001` | SYS.1 | On `DefrostReq` from HMI, `HPC-CENTRAL` or validated frost-risk inference, the ECU shall inhibit recirculation, command windshield air distribution and request blower duty within the calibrated defrost FTTI *(illustrative 200 ms command, 2 s air response)* with no dependence on 1000BASE-T1 availability. | Preserve driver forward visibility as an availability safety goal. | ASIL-B *(illustrative)* | `REQ-BD-SF-001`, `REQ-BODY-SEAT-001`, `REQ-BD-FN-001`, `UC-BD-05` | HIL defrost arbitration plus windshield fog chamber | `UC-HVAC-01`, `UC-HVAC-02` |
| `REQ-HVAC-FN-002` | SWE.1 | The ECU shall arbitrate front and rear zone setpoints, map them to blend/recirculation flap commands over LIN and report actual flap position and blower duty back to `ECU-BD-CLIM-Z` with invalid/stale flags. | Deterministic closed-loop multi-zone comfort. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-IF-003`, `REQ-BODY-SYS-003` | LIN schedule trace and HIL setpoint sweep | `UC-HVAC-03` |
| `REQ-HVAC-FN-003` | SWE.1 | On blower stall, flap end-stop stall, open/short load or over-temperature, the ECU shall derate or cut back to a defrost-capable safe state, report a Dem event with snapshot and keep manual defrost available. | Prevent heater/blower fire and retain visibility. | ASIL-B *(illustrative)* | `REQ-BD-SF-004`, `REQ-BD-EN-003`, `REQ-BD-DI-003` | Fault injection on LIN responder, current sense and thermal ADC | `UC-HVAC-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-PT-001` | SYS.2 | Defrost command issuance from valid input shall complete within 50 ms *(illustrative)* and end-to-end availability reaction within FTTI <= 200 ms *(illustrative)*; flap full travel is 2–5 s *[sourced]* and is explicitly decoupled from the defrost command FTTI. | Separate fast safety arbitration from slow mechanical travel. | ASIL-B *(illustrative)* | `REQ-BD-PT-001`, `REQ-BD-SF-002`, [Ref 12] | Timestamped HIL bus trace with Ethernet severed | `UC-HVAC-01` |
| `REQ-HVAC-PT-002` | SWE.2 | `SWC-HVAC-DEFROST` shall run in a 10 ms cyclic task, `SWC-HVAC-BLOWER` in a 5 ms task and `SWC-HVAC-BLEND-DIAG` in a 20 ms task with WCET <= 30 % of each period *(illustrative)*; LIN commander runs at 20 kbit/s typical within the 1–20 kbit/s LIN 2.2A range with 150 ms frame timeout *(illustrative)* [Ref 12, Ref 14]. | Deterministic isolation of safety-relevant defrost and current supervision. | ASIL-B *(illustrative)* | `REQ-BD-PT-003`, `REQ-BD-SF-003` | WCET target measurement and LIN schedule audit | `UC-HVAC-03`, `UC-HVAC-04` |
| `REQ-HVAC-PT-003` | NFR | HVAC-attributable parked current shall target <100 µA per 12 V ECU *(sourced OEM target)* with <500 µA at 24 V and periodic wake duty budgeted separately *(assumption)*; verify with LV 124 E-19 after 2 h soak [Ref 10, D4 web-evidence G-01](../web-evidence/04-body-comfort-lighting.md). | Replace superseded mA-class targets with µA-class budgets. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002`, G-01 | E-19 closed-circuit bench measurement over 2 h soak | `UC-HVAC-05`, `UC-HVAC-06` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-SF-001` | SYS.1 | Safety Goal: preserve windshield defrost/defog capability and prevent blower/heater thermal hazard under single-point faults in `ECU-BD-HVAC`; ASIL-B is the catalogue allocation pending OEM HARA [Ref 6, Ref 7]. | Concept-phase safety goal derived from severity, exposure and controllability. | ASIL-B *(illustrative)* | `REQ-BD-SF-001`, `HAZ-BD-001` | HARA, FTA, FMEDA sign-off | `UC-HVAC-01`, `UC-HVAC-04` |
| `REQ-HVAC-SF-002` | SYS.2 | TSR: defrost enable and blower power enables shall use dual-inverted storage, E2E CRC + counter + Data-ID verification before actuation, eFuse hardware comparator cut-off and an SBC independent watchdog; safe state = outside-air recirculation OFF, defrost-capable blend, blower off or derated. | Detect random and systematic faults; ensure FFI between ASIL-B defrost and QM comfort runnables per ISO 26262-9 [Ref 7]. | ASIL-B *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-004`, `REQ-BD-EN-003` | Fault injection on CRC, counter, dual-word, current sense and watchdog | `UC-HVAC-01`, `UC-HVAC-04` |
| `REQ-HVAC-SF-003` | SWE.1 | SSR: a `ShedCommand` shall never shed the defrost minimum duty or recirculation-veto state; E2E/SecOC rejection shall hold last safe state and report `Dem`; loss of LIN flap feedback shall not command an unverified recirculation close. | Fail-safe rather than fail-dangerous on communication loss. | ASIL-B *(illustrative)* | `REQ-BD-SF-003`, `REQ-BD-IF-004`, `REQ-BD-EN-004` | Unit fault injection and integration HIL | `UC-HVAC-02`, `UC-HVAC-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-SE-001` | SYS.2 | CAN FD defrost, blower and shed command I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 3]. | Authenticity and freshness of actor commands. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-HVAC-01` |
| `REQ-HVAC-SE-002` | SWE.1 | Protected diagnostic writes to defrost curves, blower I2t/eFuse trip curves and flap calibration shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter [Ref 5, Ref 11]. | Block unauthorised calibration and downgrade. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication bypass and signed-rollback test | `UC-HVAC-06` |
| `REQ-HVAC-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation, duplicate LIN NAD responses and unauthenticated SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound external attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Fuzz test on diagnostic and service ports | `UC-HVAC-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-DI-001` | SYS.2 | The HVAC partition shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` storing events and snapshots; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 5, Ref 13]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-003` | UDS conformance suite and timing measurement | `UC-HVAC-06` |
| `REQ-HVAC-DI-002` | SWE.2 | LIN blower and flap responders shall be reachable via UDSonLIN segmented transport on `0x3C` master request / `0x3D` slave response with classic checksum, unique NAD and functional NAD `0x7E` single-frame only; hierarchical ZCU ↔ rear climate ↔ leaf gateway and schedule starvation detection apply where a DCU/climate unit commands leaf nodes (G-10) [Ref 12, Ref 13]. | Reach front and rear air-handling responders. | QM / P1 | `REQ-BD-DI-002`, `REQ-BD-CF-002`, G-10 | Multi-frame gateway and starvation fault test | `UC-HVAC-03`, `UC-HVAC-06` |
| `REQ-HVAC-DI-003` | SWE.3 | DTCs shall store a snapshot of battery voltage, ambient/junction temperature, blower current, flap position and SecOC/E2E failure counters; `0x31` RoutineControl shall cover flap end-stop learn, blower stall self-test and eFuse self-test with checksummed NVM result *(DTC hex codes illustrative)* [Ref 5, Ref 13]. | Traceable diagnosis and EOL calibration. | QM / ASIL-B *(illustrative)* | `REQ-BD-DI-003`, `REQ-BD-DI-004` | Fault injection plus `0x19` snapshot readback | `UC-HVAC-04`, `UC-HVAC-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent blower/flap groups at a configuration gate rather than by unconditional software branching; invalid CRC defaults to defrost-capable safe coding. | One binary family across variants with deterministic fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-HVAC-03`, `UC-HVAC-05` |
| `REQ-HVAC-CF-002` | SWE.2 | LDF, NAD tables, flap mapping and blower eFuse trip curves shall be generated from canonical D4 topology with CRC-protected calibration sets; each eFuse channel is bound to wire gauge, inrush profile and I2t curve (G-09) [Ref 12, Ref 13]. | Avoid frame collision, calibration drift and wire damage. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004`, G-09 | LDF static audit and eFuse I2t bench trace | `UC-HVAC-03`, `UC-HVAC-04` |
| `REQ-HVAC-CF-003` | SWE.3 | Market coding shall select UN R21/R48-linked defrost and regional defog policy by data without forking safety mechanism source code; `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 8]. | Regulatory compliance by configuration. | QM / ASIL-B *(illustrative)* | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-HVAC-01`, `UC-HVAC-05` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE [Ref 2] and SecOC MAC + freshness on defrost, blower and shed commands [Ref 3]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-HVAC-01`, `UC-HVAC-05` |
| `REQ-HVAC-IF-002` | SYS.2 | Climate setpoints and defrost requests over SOME/IP + SD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; timeout *(illustrative 300 ms; SD TTL 3 s assumption)* shall hold last safe local defrost-capable state and never assert recirculation. | SOA orchestration without comfort or safety downgrade. | ASIL-B *(illustrative)* | `REQ-BD-IF-002` | SiL service-loss test | `UC-HVAC-02` |
| `REQ-HVAC-IF-003` | SWE.2 | LIN blower/flap frames shall carry 1–8 data bytes with PID parity and enhanced checksum for 2.x responders; diagnostic frames `0x3C`/`0x3D` use classic checksum; safety-relevant blower/flap frames add a payload counter *(illustrative)* at 20 kbit/s typical [Ref 12, Ref 14]. | Detect corrupted or stale LIN actuator data. | ASIL-B *(illustrative)* | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-HVAC-03`, `UC-HVAC-06` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 supply code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B as specified by the vehicle electrical architecture; 24 V `VAR-CVAN-001` uses code E 10–32 V [Ref 8]. | Electrical stress survival without unsafe blower state. | ASIL-B *(illustrative)* | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-HVAC-05` |
| `REQ-HVAC-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 10]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 8]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-HVAC-04` |
| `REQ-HVAC-EN-003` | HWE | Blower power stage and eFuse channels shall derate current on junction-temperature rise and cut back to a defrost-capable state before thermal shutdown *(derate 105 °C / cut-off 125 °C illustrative)*; outputs shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` where applicable [Ref 10, G-09]. | Prevent thermal damage and preserve visibility. | ASIL-B *(illustrative)* | `REQ-BD-EN-003`, `REQ-BD-SF-004`, G-09 | Thermal chamber load test and eFuse trip measurement | `UC-HVAC-04`, `UC-HVAC-05` |

---
