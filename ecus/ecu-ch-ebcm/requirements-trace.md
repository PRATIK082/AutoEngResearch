# ECU-CH-EBCM Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ebcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ebcm.md).

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows follow the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-FUN-001` | SYS.1 / SWE.1 | Convert dual pedal demand into graduated service braking and execute repeated ABS full cycling on all four wheels | UN R13-H Annex 6 full cycling definition | ASIL-D / P0 | `REQ-CH-FUN-001`, `UC-CH-001` | `ATP-EBCM-001` track Type-0; `STP-EBCM-001` HIL low-mu | `UC-EBCM-001` |
| `REQ-EBCM-FUN-002` | SYS.1 / SWE.1 | Compute desired yaw from steering, speed and adhesion with direct yaw rate and estimated side-slip derivative; apply individual four-wheel pressure commands concurrent with ABS/TCS | UN R13-H §2.25, Annex 9 Part A 2.1/2.3; FMVSS 126 S5.1.1/S5.1.3 | ASIL-D / P0 | `REQ-CH-FUN-002`, `REQ-CH-FUN-003` | `ATP-EBCM-002` Sine with Dwell; `ITP-EBCM-001` | `UC-EBCM-002` |
| `REQ-EBCM-FUN-003` | SWE.1 / SWE.3 | Merge TCS torque truncation and HSA grade hold into the same valve/pump allocation without violating the ABS wheel-slip ceiling | D2 §6 `ECU-CH-EBCM` merge note | ASIL-D / P0 | `REQ-CH-FUN-003`, `UC-CH-003` | `ITP-EBCM-002` merged-function bench | `UC-EBCM-003` |
| `REQ-EBCM-FUN-004` | SWE.1 | Gate `CA_AEB_DecelReq` and `CA_MRM_SteerReq` on E2E + SecOC, ODD validity and SOTIF confidence; cancel ADAS authority on confidence loss without cancelling driver braking | ISO 21448:2022; `REQ-CH-SAF-004` | ASIL-D / P0 | `REQ-CH-FUN-004`, `REQ-CH-VAR-002` | `STP-EBCM-004` SOTIF trigger injection | `UC-EBCM-005` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-PERF-001` | SYS.1 | Achieve Type-0 mean fully developed deceleration >= 6.43 m/s² and worst-axle brake force within <= 0.6 s | UN R13-H §2.1.1 and §3.1.1 sourced limits | ASIL-D / P0 | `REQ-CH-PERF-001` | `ATP-EBCM-001` vehicle track | `UC-EBCM-001` |
| `REQ-EBCM-PERF-002` | SYS.2 / SWE.2 | Run pressure modulation at 2–5 ms and slip/yaw estimation <= 10 ms *(illustrative)* with bounded jitter and no overrun | 10–20 ms illustrative FTTI budget; web-evidence G11 per-goal derivation | ASIL-D / P0 | `REQ-CH-PERF-003` | `ITP-EBCM-003` OS timing trace | `UC-EBCM-001`, `UC-EBCM-002` |
| `REQ-EBCM-PERF-003` | SYS.1 / SWE.3 | Detect and react to safety-relevant sensor/actuator faults within 10–20 ms FTTI *(illustrative)* before unsafe pressure persists | `SG-CH-EBCM-001/002` FTTI budget *(assumption)* | ASIL-D / P0 | `REQ-CH-SAF-001` | `STP-EBCM-002` HIL fault injection | `UC-EBCM-007` |
| `REQ-EBCM-PERF-004` | SYS.1 | Retain >= 5.15 m/s² Type-0 capability under a single electrical failure affecting ABS only | UN R13-H Annex 6 §4.2 (80 percent of prescribed performance) | ASIL-D / P0 | `REQ-CH-SAF-001` | `ATP-EBCM-003` single-failure braking run | `UC-EBCM-007` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-SAF-001` | SYS.1 | `SG-CH-EBCM-001`: prevent loss of service braking including ETBS reserve exhaustion; `SG-CH-EBCM-002`: prevent unintended yaw torque; safe state = fail-silent primary modulation with passive hydraulic or independent backup braking, yellow/red/acoustic escalation | UN R13-H 02 ETBS Annex 4 Part B and Annex 8; HARA *(assumption)* | ASIL-D / P0 | `REQ-CH-SAF-001`, `HAZ-CH-EBCM-001` | `ATP-EBCM-001`, `ATP-EBCM-004`, `STP-EBCM-002` | `UC-EBCM-006`, `UC-EBCM-007` |
| `REQ-EBCM-SAF-002` | SYS.2 / HWE | Achieve ASIL-D hardware targets PMHF under 10 FIT, SPFM >= 99 percent, LFM >= 90 percent through lockstep core, dual rail, valve current sense and independent watchdog; any decomposition requires verified independence and DFA | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-9:2018 Table 1 and Clause 7](https://www.iso.org/standard/68391.html), accessed 2026-12-26; D2 G2 | ASIL-D / P0 | `REQ-CH-SAF-002`, `REQ-CH-PERF-005` | `STP-EBCM-005` FMEDA and dependent-failure analysis | `UC-EBCM-006`, `UC-EBCM-007` |
| `REQ-EBCM-SAF-003` | SWE.1 / SWE.3 | Dual-inverted valve/pump enable words, independent monitor-core check of pressure request vs pedal/yaw plausibility, E2E CRC/counter check before solenoid energisation | ISO 26262-6/9 FFI and defensive patterns | ASIL-D / P0 | `REQ-CH-SAF-001`, `MOD-CH-001` | `UTP-EBCM-SAF-001`, `ITP-EBCM-003` | `UC-EBCM-005`, `UC-EBCM-007` |
| `REQ-EBCM-SAF-004` | SYS.2 | Implement ETBS Energy Management System with reserve state, at least two independent circuits each acting on at least two wheels (heavy-vehicle principle), 8 full applications + 9th secondary, red warning, acoustic <= 60 s and low-energy emergency deceleration to <= 20 km/h within 60 s after acoustic | [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), [GRVA-16-07e](https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-001`, UN R13-H 02 Annex 8 | `ATP-EBCM-004` ETBS reserve and warning-ladder rig | `UC-EBCM-006` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signature-verified A/B images, rollback protection and signed ABS/ESC/ETBS calibration before enabling modulation | UN R155 / [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-EBCM-006` signed/unsigned image test | `UC-EBCM-007` |
| `REQ-EBCM-SEC-002` | SYS.2 / SWE.2 | Protect `CA_AEB_DecelReq`, `CA_MRM_SteerReq` and ADAS stability PDUs with SecOC MAC + freshness; protect chassis PDUs with AUTOSAR E2E P04/P05 | `REQ-CH-SEC-002`; spoofing/replay TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-EBCM-004` replay and MAC mismatch | `UC-EBCM-005` |
| `REQ-EBCM-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` calibration writes, `0x31` actuator self-tests and ETBS parameter changes unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is stationary with pedal released *(assumption)* | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); `REQ-CH-SEC-004` | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-EBCM-005` negative-response test | `UC-EBCM-007` |
| `REQ-EBCM-SEC-004` | SYS.2 | Block OTA activation while `ABS_CYCLING`, `ESC_ACTIVE`, `HSA_HOLD` or `ETBS_WARN` is set; report RXSWIN to `ECU-SY-VHM` / `ECU-SY-UCM` | UN R156 01 series (in force 2026-06-04) | ASIL-D / SEC-P1 | `REQ-CH-SEC-003`, `REQ-CH-DIA-005` | `ATP-EBCM-005` OTA inhibition test | `UC-EBCM-007` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001`; UN R13-H Annex 8 verification plans | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-EBCM-005` UDS conformance | `UC-EBCM-007` |
| `REQ-EBCM-DIA-002` | SWE.1 | Store DTC plus freeze frame for wheel-speed plausibility, yaw/IMU implausibility, pressure-sensor divergence, pump/valve electrical faults, E2E/SecOC loss, lost communication and ETBS reserve/EMS faults; drive yellow ABS/ESC and red ETBS warnings | UN R13-H Annex 6 §4.1, 02 series ETBS warning ladder; `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-EBCM-002`, `ATP-EBCM-004` | `UC-EBCM-006`, `UC-EBCM-007` |
| `REQ-EBCM-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for inlet/outlet valve self-test, pump prime, pressure-sensor offset learn and ETBS reserve health check only under authenticated workshop safing | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-EBCM-006` routine test | `UC-EBCM-007` |
| `REQ-EBCM-DIA-004` | SYS.2 | Report RXSWIN, part-number, calibration-signature and ETBS reserve-health DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified brake software | `REQ-CH-DIA-005`, UN R156 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-EBCM-005` RXSWIN check | `UC-EBCM-006`, `UC-EBCM-007` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, enable regen-to-friction blend 0.2–0.3 g with `ECU-PT-VCU`/`BMS`/`MCU`, dual `ECU-CH-PED` demand arbitration and ABS regen cut-out | `REQ-CH-VAR-001`; [Bosch ESP hev module](https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-EBCM-006` BEV blend validation | `UC-EBCM-004` |
| `REQ-EBCM-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable direct ASIL-D ADAS AEB/MRM gate with ISO 21448:2022 SOTIF confidence cancellation and periodic E2E/SecOC frames | `REQ-CH-VAR-002`, D2 G8 | ASIL-D / P0 | `REQ-CH-VAR-002`, `REQ-CH-SAF-004` | `STP-EBCM-004` SOTIF trigger injection | `UC-EBCM-005` |
| `REQ-EBCM-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure UN R13 Annex 13 ABS categories, Annex 21 directional/roll-over stability and two independent braking circuits each acting on at least two wheels via signed variant coding | `REQ-CH-VAR-003`; [GRVA-16-07e](https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-EBCM-007` heavy-vehicle test | `UC-EBCM-002`, `UC-EBCM-006` |
| `REQ-EBCM-VAR-004` | SWE.2 / SWE.3 | Preserve one signed variant-coding source of truth so merging `ABS`+`ESC`+`TCS`+`HSA` never drops any functional ID, safety goal, DTC ownership or `Implements` trace | `REQ-CH-VAR-004`; D2 G1 | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-EBCM-007` variant-matrix and trace audit | `UC-EBCM-007` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-IF-001` | SYS.2 / SWE.2 | Protect wheel/pedal/status PDUs with E2E Profile 5 (8-bit counter, 16-bit CRC poly 0x1021, implicit 16-bit Data ID, 3-byte overhead) and IMU/ADAS PDUs with Profile 4 (16-bit length, 16-bit counter, 32-bit CRC poly 0xF4ACFB13, 32-bit explicit Data ID, 12-byte header), little-endian | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; D2 G9 | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-EBCM-004` CRC/counter injection | `UC-EBCM-001`, `UC-EBCM-005` |
| `REQ-EBCM-IF-002` | SWE.2 / SWE.3 | Budget 64-byte CAN FD frames per D2 G9: P04 leaves up to 52 bytes for user data before SecOC freshness/MAC and PDU overhead; P05 leaves up to 61 bytes; on 8-byte Classic CAN only P05 fits (5 bytes user data), never P04 *(illustrative frame size)* | D2 G9; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-IF-001`, D2 G9 | `ITP-EBCM-008` bus-load and payload audit | `UC-EBCM-001`, `UC-EBCM-002` |
| `REQ-EBCM-IF-003` | SWE.1 | Publish `CH_EBCM_PressCmd` (bar), `CH_WSS_1..4` (rad/s), `CH_ESC_YawErr` (deg/s), `CH_EBCM_ActiveFlags`, `CH_VDC_TorqueLimit` (Nm) and `CH_EBCM_ReserveState` with explicit units, scaling and timeout supervision | D2 §6 `ECU-CH-EBCM` signal list | ASIL-D / P0 | `REQ-CH-IF-003`, D2 §6 | `ITP-EBCM-002` signal matrix check | `UC-EBCM-002`, `UC-EBCM-004` |
| `REQ-EBCM-IF-004` | SWE.1 | Accept `CA_AEB_DecelReq` (m/s²), `CA_MRM_SteerReq` (deg) and dual `CH_PED_Demand_a/b` (m/s²) only with valid E2E + SecOC and heartbeat <= 100 ms *(illustrative)*; ADAS timeout cancels ADAS authority only | `REQ-CH-IF-002`, `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-002`, `REQ-CH-IF-004` | `STP-EBCM-004` heartbeat loss | `UC-EBCM-005`, `UC-EBCM-007` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EBCM-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot cause unintended solenoid actuation or loss of wheel-speed sensing | UN R13-H Annex 6 §4.3 requires UN R10 compliance | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-EBCM-008` EMC chamber | `UC-EBCM-007` |
| `REQ-EBCM-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, 6 V cold-crank dip *(illustrative)* and jump-start without losing NvM calibration, ETBS reserve monitoring or entering an unsafe valve state | `REQ-CH-ENV-002`, ISO 26262-4 6.4.2 NOTE 3 | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-EBCM-009` supply transient bench | `UC-EBCM-006`, `UC-EBCM-007` |
| `REQ-EBCM-ENV-003` | SYS.2 / HWE | Feed EBCM critical rail from `PWR-LV-CRITICAL` independent of comfort shedding; one eFuse trip shall never remove both primary modulation and backup brake demand or ETBS reserve monitoring | `REQ-CH-ENV-003`, D2 G13 | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-EBCM-005` supply FMEA | `UC-EBCM-006` |
| `REQ-EBCM-ENV-004` | HWE / SWE.1 | Thermally derate pump duty above 105 C board temperature *(illustrative)* prioritising driver service braking over ADAS/comfort; pump shutdown shall never disable passive hydraulic braking | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-EBCM-007` thermal soak | `UC-EBCM-001`, `UC-EBCM-007` |

---
