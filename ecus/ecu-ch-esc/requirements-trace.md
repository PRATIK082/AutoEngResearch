# ECU-CH-ESC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-esc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-esc.md).

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-FUN-001` | SYS.1 / SWE.1 | Convert dual pedal demand into graduated service braking and execute repeated ABS full cycling on all four wheels | UN R13-H Annex 6 definition of full cycling and Type-0 performance | ASIL-D / P0 | `REQ-CH-FUN-001`, `UC-CH-001` | `ATP-ESC-001` track Type-0; `STP-ESC-001` HIL low-mu | `UC-ESC-001` |
| `REQ-ESC-FUN-002` | SYS.1 / SWE.1 | Compute reference yaw rate from steering angle and speed using a desired-yaw model, directly measure yaw rate and estimate side-slip derivative | UN R13-H §2.25.2–2.25.3 ESC definition | ASIL-D / P0 | `REQ-CH-FUN-002`, `UC-CH-002` | `ATP-ESC-002` Sine with Dwell; `UTP-ESC-WSS-002` | `UC-ESC-002` |
| `REQ-ESC-FUN-003` | SWE.1 / SWE.3 | Apply individual four-wheel pressure commands to generate a correcting yaw moment for oversteer and understeer, concurrent with ABS and TCS | UN R13-H Annex 9 Part A 2.1 and 2.3 | ASIL-D / P0 | `REQ-CH-FUN-002`, `UC-CH-002` | `ITP-ESC-MOD-001` valve bench; `ATP-ESC-002` | `UC-ESC-002`, `UC-ESC-004` |
| `REQ-ESC-FUN-004` | SWE.1 | Modify propulsion torque via `CH_VDC_TorqueLimit` to `ECU-PT-VCU` / `ECU-PT-EAXLE` when ESC torque assistance is required | UN R13-H §2.25.5 propulsion-torque modification | ASIL-D / P1 | `REQ-CH-IF-003`, `UC-CH-002` | `ITP-ESC-004` bus integration | `UC-ESC-003` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-PERF-001` | SYS.1 | Achieve Type-0 mean fully developed deceleration >= 6.43 m/s² (engine disconnected) and worst-axle brake force within <= 0.6 s | UN R13-H §2.1.1 and §3.1.1 sourced limits | ASIL-D / P0 | `REQ-CH-PERF-001`, `REQ-CH-FUN-001` | `ATP-ESC-001` vehicle track | `UC-ESC-001` |
| `REQ-ESC-PERF-002` | SYS.2 / SWE.2 | Run wheel-speed/slip task <= 10 ms and pressure-modulation task at 2–5 ms with bounded jitter and no task overrun *(illustrative)* | FTTI 10–20 ms *(illustrative)* allocation | ASIL-D / P0 | `REQ-CH-PERF-003` | `ITP-ESC-002` OS timing trace; `STP-ESC-002` CPU load injection | `UC-ESC-001`, `UC-ESC-002` |
| `REQ-ESC-PERF-003` | SYS.1 / SWE.3 | Detect and react to a safety-relevant sensor or actuator fault within 10–20 ms FTTI *(illustrative)* before unsafe pressure persists | `SG-CH-01` FTTI budget | ASIL-D / P0 | `REQ-CH-SAF-001` | `STP-ESC-003` fault injection at HIL | `UC-ESC-007` |
| `REQ-ESC-PERF-004` | SYS.2 | Retain >= 5.15 m/s² Type-0 capability (80 % of prescribed performance) under a single electrical failure affecting ABS only | UN R13-H Annex 6 §4.2 sourced limit | ASIL-D / P0 | `REQ-CH-SAF-001` | `ATP-ESC-003` single-failure braking run | `UC-ESC-007` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-SAF-001` | SYS.1 | `SG-CH-01`: prevent unintended loss of service braking; `SG-CH-02`: prevent unintended yaw torque; FTTI 10–20 ms *(illustrative)*; safe state = fail-silent primary modulation with conventional hydraulic braking and yellow warning | HARA of loss of braking / unintended destabilisation | ASIL-D / P0 | `REQ-CH-SAF-001`, `HAZ-CH-001` | `ATP-ESC-001`, `STP-ESC-003` | `UC-ESC-007` |
| `REQ-ESC-SAF-002` | SYS.2 / HWE | Achieve ASIL-D hardware targets PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % at item level through lockstep core, dual-rail supply, independent watchdog and valve current feedback | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; ASIL decomposition `B(D)+B(D)` only with proven independence | ASIL-D / P0 | `REQ-CH-SAF-002`, `REQ-CH-PERF-005` | `STP-ESC-004` FMEDA and fault injection | `UC-ESC-007` |
| `REQ-ESC-SAF-003` | SWE.1 / SWE.3 | Dual-inverted storage for valve/pump enable, independent monitor core check of pressure request vs pedal and yaw plausibility, and E2E CRC/counter check before any solenoid energisation | Freedom from interference and ASIL-D defensive pattern (Decomposition Standard §7) | ASIL-D / P0 | `REQ-CH-SAF-001`, `MOD-CH-001` | `UTP-ESC-MON-001`, `ITP-ESC-003` | `UC-ESC-006`, `UC-ESC-007` |
| `REQ-ESC-SAF-004` | SYS.2 | Prevent bus-off / flooding and zonal QM tasks from delaying ESC closed-loop tasks through hardware-isolated `SAFETY-ISLAND` scheduling and FFI budget | `G1` placement gate; [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-005`, `G1` | `STP-ESC-005` bus-load and interference test | `UC-ESC-007` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signature-verified A/B images and rollback protection before enabling hydraulic modulation | UN R155 / ISO/SAE 21434 against malicious calibration or firmware | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-ESC-006` signed/unsigned image test | `UC-ESC-007` |
| `REQ-ESC-SEC-002` | SYS.2 / SWE.2 | Protect `CA_AEB_DecelReq`, `CA_MRM_SteerReq` and ADAS stability PDUs with SecOC MAC + freshness value; protect chassis PDUs with AUTOSAR E2E P04/P05 | `REQ-CH-SEC-002`, spoofing / replay TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-ESC-005` replay and MAC mismatch | `UC-ESC-006` |
| `REQ-ESC-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` calibration writes and `0x31` actuator routines unless UDS `0x27`/`0x29` authentication passes and vehicle is at standstill with brake pedal released *(assumption)* | `REQ-CH-SEC-004`; workshop safing | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-ESC-006` negative-response test | `UC-ESC-007` |
| `REQ-ESC-SEC-004` | SYS.2 | Block OTA activation while `ABS_ACTIVE`, `ESC_ACTIVE` or `HSA_HOLD` is set; log security events to `ECU-SY-EDR` / IDS | `REQ-CH-SEC-003`; UN R156 safe-state update gate | ASIL-D / SEC-P1 | `REQ-CH-SEC-003` | `ATP-ESC-004` OTA inhibition test | `UC-ESC-007` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-ESC-006` UDS conformance | `UC-ESC-007` |
| `REQ-ESC-DIA-002` | SWE.1 | Store DTC plus freeze frame for wheel-speed plausibility, yaw/IMU implausibility, pressure sensor divergence, pump/valve electrical faults, E2E/SecOC loss and lost communication, and drive the yellow ABS/ESC warning lamp | UN R13-H Annex 6 §4.1 optical warning; `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-ESC-003` fault injection | `UC-ESC-007` |
| `REQ-ESC-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for inlet/outlet valve self-test, pump prime and pressure-sensor offset learn only under authenticated workshop safing conditions | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-ESC-007` routine test | `UC-ESC-007` |
| `REQ-ESC-DIA-004` | SYS.2 | Report RXSWIN, part-number and calibration-signature DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified brake software | `REQ-CH-DIA-005`, UN R156 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-ESC-004` RXSWIN check | `UC-ESC-007` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, enable regen-to-friction blend coordination with `ECU-PT-VCU` and dual `ECU-CH-PED` demand arbitration while retaining hydraulic ABS/ESC | `REQ-CH-VAR-001` | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-ESC-005` BEV blend validation | `UC-ESC-001`, `UC-ESC-003` |
| `REQ-ESC-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable direct ASIL-D ADAS stability channel and SOTIF-trigger cancellation of low-confidence requests | `REQ-CH-VAR-002`, ISO 21448:2022 | ASIL-D / P0 | `REQ-CH-VAR-002`, `REQ-CH-SAF-004` | `STP-ESC-007` SOTIF trigger injection | `UC-ESC-006` |
| `REQ-ESC-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure UN R13 Annex 13 ABS category and Annex 21 directional/roll-over stability parameters via signed variant coding | `REQ-CH-VAR-003` | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-ESC-006` heavy-vehicle test | `UC-ESC-002` |
| `REQ-ESC-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so a packaging merge into `ECU-CH-EBCM` never drops safety goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004` | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-ESC-008` variant-matrix audit | `UC-ESC-007` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-IF-001` | SYS.2 / SWE.2 | Protect wheel-speed, yaw/IMU and pedal PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID) or Profile 4 (CRC-32P4 poly 0x1F4ACFB13, 16-bit counter, 16-bit length, 32-bit explicit Data ID), little-endian byte order | [AUTOSAR E2E Protocol Specification R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-26; `REQ-CH-IF-001` | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-ESC-005` CRC/counter fault injection | `UC-ESC-001`, `UC-ESC-006` |
| `REQ-ESC-IF-002` | SWE.1 | Supervise dual pedal channels `CH_PED_Demand_a` (m/s²) and `CH_PED_Demand_b` (m/s²) with independent E2E Data IDs; divergence > 10 % for > 30 ms *(illustrative)* sets plausibility fault and degrades to safe hydraulic demand | `REQ-CH-IF-002` | ASIL-D / P0 | `REQ-CH-IF-002` | `UTP-ESC-WSS-004`, `STP-ESC-003` | `UC-ESC-001`, `UC-ESC-007` |
| `REQ-ESC-IF-003` | SWE.2 | Publish `CH_IMU_YawRate` (deg/s), `CH_ESC_YawErr` (deg/s), `CH_ESC_PressureCmd` (bar), `CH_VDC_TorqueLimit` (Nm) and `CH_WSS_1..4` (rad/s) with explicit units, integer scaling and timeout supervision | D2 §6 `ECU-CH-ESC` signal list | ASIL-D / P0 | `REQ-CH-IF-003`, D2 §6 | `ITP-ESC-002` signal matrix check | `UC-ESC-002`, `UC-ESC-003` |
| `REQ-ESC-IF-004` | SWE.1 | Accept `CA_AEB_DecelReq` (m/s²) and `CA_MRM_SteerReq` (deg) only with valid E2E + SecOC and heartbeat interval <= 100 ms *(illustrative)*; on timeout cancel ADAS stability request without cancelling driver braking | `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-ESC-007` heartbeat loss | `UC-ESC-006` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ESC-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so radiated or conducted disturbance cannot cause unintended solenoid actuation or loss of wheel-speed sensing | UN R13-H Annex 6 §4.3 requires compliance with UN R10 | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-ESC-008` EMC chamber | `UC-ESC-007` |
| `REQ-ESC-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without losing non-volatile calibration or entering an unsafe valve state | `REQ-CH-ENV-002`, protocol §2 | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-ESC-009` supply transient bench | `UC-ESC-007` |
| `REQ-ESC-ENV-003` | SYS.2 / HWE | Feed ESC critical rail from `PWR-LV-CRITICAL` independent of comfort load shedding; one eFuse trip shall never remove both primary modulation and backup brake demand path | `REQ-CH-ENV-003` | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-ESC-004` power fault injection | `UC-ESC-007` |
| `REQ-ESC-ENV-004` | HWE / SWE.1 | Thermally derate pump duty above 105 C board temperature *(illustrative)* while prioritising driver service braking over comfort or ADAS stability functions; pump shutdown shall never disable passive hydraulic braking | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-ESC-007` thermal soak | `UC-ESC-001`, `UC-ESC-007` |

---
