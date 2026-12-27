# ECU-BD-SEAT Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-seat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-seat.md).

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-SEAT-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `REQ-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-FN-001` | SYS.1 | The ECU shall classify front-seat occupancy as `EMPTY`, `OCCUPIED_ADULT`, `OCCUPIED_SMALL`, `OBJECT` or `UNKNOWN` using pressure/capacitive sensing plus buckle and position plausibility, publishing validity flags to `ECU-CH-SRS`; the restraint controller retains sole deployment authority *[SEooC boundary]*. | Prevent misclassification while respecting DASS/airbag suppression safety boundary. | ASIL-B *(illustrative; OEM HARA pending)* / P0 | `REQ-BD-SF-001`, `REQ-BODY-SEAT-001`, DASS definition [Ref 15] | Occupancy bench with anthropomorphic and object loads + buckle fault injection | `UC-SEAT-01` |
| `REQ-SEAT-FN-002` | SWE.1 | On authenticated `SeatPosCmd` or memory recall, the ECU shall drive seat adjustment motors with obstruction and end-stop supervision, stagger concurrent motor starts *(illustrative 50–150 ms)* and inhibit all motion on E2E-valid crash signal. | Prevent trap injury, electrical overload and post-crash motion. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-002`, `REQ-BD-FN-004`, `REQ-BD-PT-003` | HIL obstruction, end-stop and crash-inhibit test | `UC-SEAT-02`, `UC-SEAT-05` |
| `REQ-SEAT-FN-003` | SWE.1 | On heater open/short load, over-temperature or supply dip, the ECU shall derate or cut back to heater-off, report a Dem event with snapshot and keep the occupancy interface available. | Prevent seat-foam burn and wire overheating while preserving restraint inputs. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-004`, `REQ-BD-EN-003`, `REQ-BD-DI-003` | Heater fault injection and thermal chamber test | `UC-SEAT-03`, `UC-SEAT-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-PT-001` | SYS.2 | Occupancy validity transition and publication latency shall be <=100 ms *(illustrative)* and heater overcurrent hardware cut-off <=20 ms *(assumption)*; the safety reaction stays in the ZCU/edge I/O island with no dependence on `HPC-CENTRAL` or Ethernet. | Bound thermal and restraint-interface reaction locally. | ASIL-B *(illustrative)* / P0 | `REQ-BD-PT-001`, `REQ-BD-SF-002` | Timestamped bus trace and hardware cut-off measurement | `UC-SEAT-01`, `UC-SEAT-03` |
| `REQ-SEAT-PT-002` | SWE.2 | `SWC-SEAT-OCCUP` shall run in a 10 ms cyclic task, `SWC-SEAT-ROUTE` in a 10 ms task and `SWC-SEAT-HEAT-DIAG` in a 5 ms task with WCET <=30 % of each period *(illustrative)*; LIN 2.2A responders run at 19.2 kbit/s typical within 1–20 kbit/s [Ref 6, Ref 7]. | Deterministic isolation of safety-relevant occupancy and thermal supervision. | ASIL-B *(illustrative)* / P0 | `REQ-BD-PT-003`, `REQ-BD-SF-003` | WCET measurement on target and LIN schedule audit | `UC-SEAT-01`, `UC-SEAT-03` |
| `REQ-SEAT-PT-003` | NFR | Seat-attributable parked current shall target <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V with wake duty budgeted separately *(assumption)*; verify with LV 124 E-19 after 2 h soak [Ref 14, D4 web-evidence G-01](../web-evidence/04-body-comfort-lighting.md). | Replace superseded mA-class parked-current targets. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002`, G-01 | E-19 closed-circuit bench measurement over 2 h soak | `UC-SEAT-04`, `UC-SEAT-06` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-SF-001` | SYS.1 | Safety Goal: prevent seat-motion trap injury, seat-heater thermal hazard and unsafe occupancy information under single-point faults in `ECU-BD-SEAT`; ASIL-B is the catalogue allocation pending OEM restraint HARA [Ref 15, Ref 17]. | Concept-phase safety goal with SEooC-FFI caveat at the restraint boundary. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-001`, `HAZ-BD-001`, [Ref 15] | HARA, FTA, FMEDA and OEM interface review | `UC-SEAT-01`, `UC-SEAT-03` |
| `REQ-SEAT-SF-002` | SYS.2 | TSR: safety-relevant seat enables and occupancy state shall use dual-inverted storage, E2E CRC + counter + Data-ID verification before actuation or publication, eFuse hardware cut-off and an SBC independent watchdog; safe state = motors off, heater off, `OccupancyState = UNKNOWN` on fault. | Detect random and systematic faults; ensure FFI between ASIL-B occupancy/thermal and QM comfort runnables per ISO 26262-9 [Ref 17]. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-002`, `REQ-BD-SF-003`, `REQ-BD-SF-004` | Fault injection on mat ADC, CRC, counter, dual-word and watchdog | `UC-SEAT-01`, `UC-SEAT-02`, `UC-SEAT-03` |
| `REQ-SEAT-SF-003` | SWE.1 | SSR: a `ShedCommand` shall never invalidate the `UNKNOWN` occupancy fallback or the crash-inhibit path; E2E/SecOC rejection shall hold last safe state, disable motion and report `Dem` immediately. | Fail-safe rather than fail-dangerous on communication loss. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-004`, `REQ-BD-EN-004`, `REQ-BD-SF-003` | Unit fault injection and integration HIL | `UC-SEAT-04`, `UC-SEAT-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-SE-001` | SYS.2 | CAN FD `SeatPosCmd`, `SeatHeatCmd`, `MemoryProfile` and `OccupancyState` I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 3]. | Authenticity and freshness of comfort commands and occupancy reports. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-SEAT-01`, `UC-SEAT-02` |
| `REQ-SEAT-SE-002` | SWE.1 | Protected diagnostic writes to occupancy thresholds, heater current limits, eFuse trip curves and memory profiles shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter [Ref 5, Ref 16]. | Block unauthorised weakening of occupancy or thermal protection. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication bypass and signed-rollback test | `UC-SEAT-06` |
| `REQ-SEAT-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation, LIN NAD spoofing and SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exposing key material. | Bound diagnostic and service attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Fuzz test on DoIP, SOME/IP-SD and LIN NAD | `UC-SEAT-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP/CAN FD with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* and UDSonLIN `0x3C`/`0x3D` for seat responders [Ref 5, Ref 6]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002` | UDS conformance and UDSonLIN multi-frame test | `UC-SEAT-06` |
| `REQ-SEAT-DI-002` | SWE.1 | On occupancy, heater or motion faults the ECU shall store a DTC snapshot of battery voltage, ambient/junction temperature, mat ADC value, buckle state, heater current and SecOC/E2E failure counters *(illustrative)*. | Field root cause for intermittents and moisture-related mat faults [Ref 18]. | QM / ASIL-B *(illustrative)* | `REQ-BD-DI-003`, `REQ-BODY-SYS-021` | Fault injection plus `0x19` snapshot readback | `UC-SEAT-01`, `UC-SEAT-03` |
| `REQ-SEAT-DI-003` | SWE.3 | `0x31` RoutineControl shall cover occupancy-mat offset learn, seat end-stop learn, heater eFuse self-test and memory-profile checksum verification, storing pass/fail and checksum in NVM [Ref 5]. | Traceable EOL and service calibration. | ASIL-B *(illustrative)* / P1 | `REQ-BD-DI-004`, [Ref 5] | EOL HIL plus calibration-corruption test | `UC-SEAT-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent rear seats, massage, ventilation and memory channels at a configuration gate; invalid CRC defaults to heater off, motion disabled and `OccupancyState = UNKNOWN` where occupancy is fitted. | Single binary family with deterministic safe fallback. | QM / ASIL-B *(illustrative)* / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-004` | Variant matrix HIL and NVM CRC corruption test | `UC-SEAT-02`, `UC-SEAT-06` |
| `REQ-SEAT-CF-002` | SWE.2 | LDF, NAD tables, seat-motor end-stop map and heater eFuse trip curves shall be variant-generated with CRC-protected calibration sets bound to wire gauge and I2t curve (G-09) [Ref 6, Ref 7, Ref 14]. | Avoid frame collision, calibration drift and wire damage. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004`, G-09 | LDF static audit and eFuse I2t bench trace | `UC-SEAT-03` |
| `REQ-SEAT-CF-003` | SWE.2 | Market coding shall select regional restraint-interface semantics and occupancy-report labels by data without forking safety mechanism source code; `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 13, Ref 15]. | Regulatory compliance by configuration. | QM / ASIL-B *(illustrative)* / P1 | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-SEAT-01`, `UC-SEAT-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE [Ref 2] and SecOC MAC + freshness on `SeatPosCmd`, `SeatHeatCmd` and `OccupancyState` [Ref 3]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-SEAT-01`, `UC-SEAT-02` |
| `REQ-SEAT-IF-002` | SWE.2 | LIN seat switch, motor and heater responder frames shall carry 1–8 data bytes with PID parity and enhanced checksum; diagnostic `0x3C`/`0x3D` uses classic checksum; safety-relevant occupancy/motion frames add a payload counter *(illustrative)* [Ref 6, Ref 7]. | Detect corrupted or stale local responder data. | ASIL-B *(illustrative)* / P1 | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter injection | `UC-SEAT-02`, `UC-SEAT-06` |
| `REQ-SEAT-IF-003` | SWE.1 | `OccupancyState`, `SeatPosition`, `HeaterStatus` and `ShedCommand` over CAN FD / SOME-IP shall carry explicit invalid/stale flags and a 100 ms *(illustrative)* heartbeat; loss of heartbeat shall never assert seat motion or heater-on. | Preserve safe state on service loss. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | SiL service-loss test and E2E status check | `UC-SEAT-01`, `UC-SEAT-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 supply code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle electrical architecture; 24 V `VAR-CVAN-001` uses code E 10–32 V [Ref 13]. | Electrical stress survival without unsafe heater or motion state. | ASIL-B *(illustrative)* / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-SEAT-04` |
| `REQ-SEAT-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 14]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 13]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-SEAT-03` |
| `REQ-SEAT-EN-003` | HWE | Heater eFuse and motor drivers shall derate on junction-temperature rise and cut back before thermal shutdown *(derate 105 °C / cut-off 125 °C illustrative)*; seat-surface temperature limit and outputs surviving LV 124 E-22 3× nominal for 30 min at `Tmax` require OEM thermal and wire validation [Ref 14, G-09]. | Prevent seat-foam burn, wire damage and motor fire risk. | ASIL-B *(illustrative)* / P1 | `REQ-BD-EN-003`, `REQ-BD-SF-004`, G-09 | Thermal chamber load test and eFuse trip measurement | `UC-SEAT-03`, `UC-SEAT-04` |

---
