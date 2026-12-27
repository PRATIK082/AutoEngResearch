# ECU-PT-ISG Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-isg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-isg.md).

## 3. Mandatory Requirement Types (8 Groups, 28 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Traceability follows [D1 domain](../domains/01-powertrain-propulsion.md) §3 and [web-evidence](../web-evidence/01-powertrain-propulsion.md) §4 `G-06`/`G-10`.

### 3.1 Functional requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-FUN-001` | The ISG function shall deliver cranking and restart torque from `ECU-PT-HCU`/`SSS` commands with resolver-based rotor position synchronisation. | `UC-ISG-01`; D1 §3.1 | `ATP-ISG-001`, `ITP-ISG-001` | **Status**: Approved |
| `REQ-PT-ISG-FUN-002` | The ISG function shall execute torque assist and regenerative torque within BMS power limits and VCU/HCU request envelopes. | `UC-ISG-02` | `ITP-ISG-001`, `ITP-ISG-002` | **Status**: Approved |
| `REQ-PT-ISG-FUN-003` | The ISG function shall regulate DC-link voltage during regen and assist within inverter current/voltage limits. | `UC-ISG-02` | `ITP-ISG-002`, `UTP-ISG-002` | **Status**: Approved |
| `REQ-PT-ISG-FUN-004` | The ISG function shall select 0-torque control, ASC or freewheeling as its FSR-defined safe state and request active discharge on the HV variant. | [S-04] inverter FSR safe states [S-11] | `STP-ISG-002`, `ITP-ISG-003` | **Status**: Approved |

### 3.2 Performance / timing requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-PERF-001` | Gate-driver DESAT detection and hardware gate inhibit shall occur in <2 µs reporting class [S-38] with 110 ns class response [S-36], within SiC SCWT 2–3 µs [S-37] on HV variant. | Web-evidence §3 [S-36][S-37][S-38] | `STP-ISG-002`, `STP-ISG-005` | **Status**: Approved |
| `REQ-PT-ISG-PERF-002` | Vehicle-level unintended torque prevention shall meet FTTI <= 60 ms *(sourced example [S-03])* pending OEM HARA budget split; this is distinct from `REQ-PT-ISG-PERF-001`. | `G-10`, [S-03][S-04][S-05] | `ATP-ISG-002`, `STP-ISG-001` | **Status**: Approved |
| `REQ-PT-ISG-PERF-003` | Command-decode, plausibility and torque-monitor functions shall complete within 200 ms *(example architecture [S-05])* or tighter OEM FTTI allocation *(assumption)*. | Web-evidence §3 [S-05] | `ITP-ISG-001`, `UTP-ISG-001` | **Status**: Approved |
| `REQ-PT-ISG-PERF-004` | HV active discharge shall complete in less than 1 s after contactor open / HVIL interruption [S-11]. | Web-evidence §3 [S-11] | `STP-ISG-002`, `ITP-ISG-003` | **Status**: Approved |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-SAF-001` | **Safety Goal `SG-PT-ISG-001`:** avoid unintended acceleration or reverse torque; `ASIL-D` *(illustrative)*, FTTI <= 60 ms *(sourced example [S-03])*, safe state 0-torque control / ASC / freewheel. | ISO 26262-3 [S-01], [S-03][S-04] | `HAZ-ISG-001`, `ATP-ISG-002`, `STP-ISG-001` | **Status**: Approved |
| `REQ-PT-ISG-SAF-002` | **Safety Goal `SG-PT-ISG-002`:** HV variant shall not leave DC link energised on HVIL open or isolation fault; `ASIL-B/D` *(illustrative)*, isolation >= 100 ohm/V DC and 500 ohm/V AC [S-09][S-10]. | UN R100 [S-09], FMVSS 305 [S-10], [S-11] | `HAZ-ISG-002`, `STP-ISG-002` | **Status**: Approved |
| `REQ-PT-ISG-SAF-003` | DESAT, overcurrent, overtemperature and resolver loss shall trigger independent hardware gate inhibit and soft/two-level turn-off within power-device protection time. | [S-36][S-37][S-38] | `ITP-ISG-003`, `UTP-ISG-003` | **Status**: Approved |
| `REQ-PT-ISG-SAF-004` | Intended regen/assist on low-adhesion or cold-battery conditions shall be bounded by BMS and ESC limits to prevent SOTIF unintended deceleration; safe torque zero on plausibility breach. | ISO 21448:2022; `UC-ISG-07` | `ATP-ISG-004`, `HAZ-ISG-003` | **Status**: Approved |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-SEC-001` | Signed A/B inverter calibration and variant binding (48 V BSG vs HV ISG) shall enforce anti-rollback under UN R156 01 series. | UN R156 01 series in force 2026-06-04 | `STP-ISG-004`, `ITP-ISG-004` | **Status**: Approved |
| `REQ-PT-ISG-SEC-002` | Gate-drive and active-discharge diagnostic routines `0x31` shall require SecurityAccess `0x27` or Authentication `0x29` (ISO 14229-1:2026), HV de-energisation and standstill. | ISO 14229-1:2026; `UC-ISG-06` | `ITP-ISG-004`, `UTP-ISG-004` | **Status**: Approved |
| `REQ-PT-ISG-SEC-003` | `PT_ISG_TorqueCmd` and BMS limit PDUs shall be E2E- and SecOC-protected; failed freshness/MAC shall command torque zero and never be treated as a valid zero or assist request. | AUTOSAR E2E [S-17], SecOC [S-18] | `ITP-ISG-001`, `ITP-ISG-003` | **Status**: Approved |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-DIA-001` | The ISG shall report `P0A93` (inverter coolant temperature performance), `U0100` (lost comm VCU/HCU), `U0293` (lost comm BMS/HV-JB) and manufacturer-specific `P1A51`..`P1A53` *(illustrative)* with freeze frame. | SAE J2012:202509 [S-26], ISO 15031-6 [S-27] | `ITP-ISG-003` | **Status**: Approved |
| `REQ-PT-ISG-DIA-002` | DESAT/OC hardware trips, resolver loss and torque-monitor violations shall latch safety events readable via `0x19` and block torque enable until service reset. | `UC-ISG-03`, `UC-ISG-04` | `ITP-ISG-003`, `UTP-ISG-003` | **Status**: Approved |
| `REQ-PT-ISG-DIA-003` | UDS `0x10`, `0x19`, `0x22`, `0x2E`, `0x31` shall expose DID `0xF4B1` and RID `0x0501` via DoIP/CAN FD gateway. | ISO 14229-1:2026, ISO 13400 | `ITP-ISG-004` | **Status**: Approved |

### 3.6 Configuration / variant requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-CFG-001` | Signed variant shall select 48 V BSG MOS inverter or HV ISG SiC inverter; SiC-specific protection and HVIL branches shall be absent on 48 V. | `G-06` | `ATP-ISG-003`, `STP-ISG-004` | **Status**: Approved |
| `REQ-PT-ISG-CFG-002` | ISG function shall be suppressed on `VAR-CEV-001` unless an explicit range-extender derivative is signed. | `REQ-PT-CFG-001` | `ATP-ISG-003` | **Status**: Approved |
| `REQ-PT-ISG-CFG-003` | FSR safe-state selection (0-torque control vs ASC vs freewheeling), crank torque limit and regen envelope shall be signed and variant-bound. | [S-04] FSR allocation | `STP-ISG-004`, `ITP-ISG-003` | **Status**: Approved |
| `REQ-PT-ISG-CFG-004` | Cranking, assist and regen priorities shall be fixed at build time and not alterable by a diagnostic or OTA payload alone. | ISO 26262-6; `UC-ISG-01` | `STP-ISG-001`, `ITP-ISG-004` | **Status**: Approved |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-IF-001` | `PT_ISG_TorqueCmd`, actual torque, DC-link voltage, speed and inverter status shall be exchanged over CAN FD with E2E Profile 4 for large/FD PDUs and Profile 11 for 8-byte PDUs, big-endian *(assumption)*. | [S-17][S-44][S-46] | `ITP-ISG-001` | **Status**: Approved |
| `REQ-PT-ISG-IF-002` | HV variant shall interface `ECU-PT-BMS`/`ECU-PT-HV-JB` for HVIL state, precharge confirmation, contactor state and active-discharge command; 48 V variant uses low-voltage enable and current-limit handoff. | `G-06`, [S-08][S-11] | `ITP-ISG-003` | **Status**: Approved |
| `REQ-PT-ISG-IF-003` | Resolver/phase-current/DC-link analogue inputs and gate-driver DESAT/OC/OT fault pins shall be hardware-connected with independent inhibit path. | [S-36][S-38] | `STP-ISG-005`, `ITP-ISG-003` | **Status**: Approved |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-ENV-001` | Control electronics and gate driver shall meet UN R10 immunity/emissions including ISO 7637-2 transients and high dv/dt switching EMC. | UN R10 [S-50]; ISO 16750 excludes EMC | `STP-ISG-005` | **Status**: Approved |
| `REQ-PT-ISG-ENV-002` | HV variant shall meet UN R100 / FMVSS 305 isolation and HVIL reconnection prevention; coolant loss shall trigger thermal derate and gate inhibit. | [S-09][S-10][S-40][S-41] | `STP-ISG-002`, `STP-ISG-005` | **Status**: Approved |
| `REQ-PT-ISG-ENV-003` | 12 V electronics standby shall align with 60–140 µA SBC class *(sourced [S-32][S-33])* and survive 6 V cold-crank hold-up *(illustrative)*. | `G-14` | `STP-ISG-005` | **Status**: Approved |

---
