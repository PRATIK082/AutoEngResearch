# ECU-CH-TCS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tcs.md).

## 3. Mandatory Requirement Types (8 Types, 30 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-FUN-001` | SYS.1 / SWE.1 | Limit driven-wheel slip under acceleration using bounded propulsion-torque truncation as the primary actuator | `REQ-CH-FUN-002`; UN R13-H §2.25.5 propulsion-torque modification | ASIL-D / P0 | `REQ-CH-FUN-002`, `UC-CH-002` | `ATP-TCS-001` low-mu launch; `STP-TCS-001` HIL | `UC-TCS-001` |
| `REQ-TCS-FUN-002` | SWE.1 / SWE.3 | Apply individual differential braking on slipping driven wheels only after torque truncation, strictly within the ABS slip ceiling | UN R13-H Annex 9 Part A 2.3 and FMVSS 126 S5.1.3 concurrent operation | ASIL-D / P0 | `REQ-CH-FUN-002` | `ITP-TCS-BRD-001` modulator integration | `UC-TCS-002`, `UC-TCS-003` |
| `REQ-TCS-FUN-003` | SYS.1 / SWE.3 | Yield to `ECU-CH-VDC` / `ECU-CH-ESC` yaw stability authority and never generate a yaw moment that increases yaw-rate error on split-mu | `REQ-CH-FUN-002` | ASIL-D / P0 | `REQ-CH-FUN-002`, `UC-CH-002` | `STP-TCS-002` split-mu HIL | `UC-TCS-002` |
| `REQ-TCS-FUN-004` | SWE.1 | Coordinate regen torque truncation with `ECU-PT-VCU` and friction replacement so deceleration continuity is maintained on BEV variants | `REQ-CH-VAR-001`; Annex 6 §5.2.5 footnote 6 | ASIL-D / P1 | `REQ-CH-VAR-001` | `ITP-TCS-004` BEV HIL blend | `UC-TCS-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-PERF-001` | SYS.1 | Detect drive-wheel slip rise and issue torque-truncation request within the 20 ms TCS FTTI budget *(illustrative — pending HARA)* | D2 §6 `ECU-CH-TCS` 20 ms *(illustrative)* | ASIL-D / P0 | `REQ-CH-PERF-003` | `STP-TCS-003` HIL slip-step injection | `UC-TCS-001` |
| `REQ-TCS-PERF-002` | SYS.2 / SWE.2 | Run slip estimation and arbitration at 5–10 ms with bounded jitter and no task overrun *(illustrative)* | FTTI allocation *(illustrative)* | ASIL-D / P0 | `REQ-CH-PERF-003` | `ITP-TCS-002` OS timing trace | `UC-TCS-001`, `UC-TCS-003` |
| `REQ-TCS-PERF-003` | SYS.1 | Detect a stale or missing powertrain torque acknowledgement and release the torque-cut request within 20 ms *(illustrative)* | Prevent unintended deceleration or torque fighting | ASIL-D / P0 | `REQ-CH-SAF-001` | `STP-TCS-004` powertrain timeout injection | `UC-TCS-005` |
| `REQ-TCS-PERF-004` | SWE.3 | Bound torque-cut slew rate to a calibrated gradient *(illustrative)* to prevent driveline shock and unintended yaw transient | Driveline and SOTIF hazard mitigation *(assumption)* | ASIL-D / P1 | `REQ-CH-FUN-002` | `UTP-TCS-TRQ-001` boundary test | `UC-TCS-001` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-SAF-001` | SYS.1 | `SG-CH-02` prevent unintended yaw torque or unintended deceleration; FTTI 20 ms *(illustrative)*; safe state = zero torque-truncation request, release differential brake, preserve driver propulsion and service braking | HARA pending; `REQ-CH-SAF-001` | ASIL-D / P0 | `REQ-CH-SAF-001`, `HAZ-CH-001` | `ATP-TCS-002`, `STP-TCS-004` | `UC-TCS-005` |
| `REQ-TCS-SAF-002` | SYS.2 / HWE | Achieve ASIL-D hardware reference targets PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % with lockstep core pair, independent watchdog and dual-rail supply | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; decomposition `B(D)+B(D)` only with proven independence | ASIL-D / P0 | `REQ-CH-SAF-001`, `REQ-CH-PERF-005` | `STP-TCS-005` FMEDA and fault injection | `UC-TCS-005` |
| `REQ-TCS-SAF-003` | SWE.1 / SWE.3 | Gate every torque-cut and differential-brake request on dual-inverted enable words, E2E CRC/counter/timeout verdict, slip plausibility and torque-slew bound | ISO 26262-6 defensive pattern and `REQ-CH-SAF-003` | ASIL-D / P0 | `REQ-CH-SAF-003`, `MOD-CH-001` | `UTP-TCS-DIA-001`, `ITP-TCS-003` | `UC-TCS-001`, `UC-TCS-005` |
| `REQ-TCS-SAF-004` | SYS.2 | Enforce FFI between TCS ASIL-D tasks and QM comfort / traction-mode tasks on any shared host; otherwise inherit ASIL-D | ISO 26262-9:2018 Clause 6 and ISO 26262-6:2018 7.4.9 | ASIL-D / P0 | `REQ-CH-SAF-005`, `G8` | `STP-TCS-006` interference and bus-load test | `UC-TCS-005` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images and rollback protection before permitting torque-cut publication | UN R155 / ISO/SAE 21434 against forged traction calibration | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-TCS-007` signed/unsigned image test | `UC-TCS-006` |
| `REQ-TCS-SEC-002` | SYS.2 / SWE.2 | Protect torque-cut and differential-brake PDUs with AUTOSAR E2E P05 and VDC/ADS PDUs with P04 + SecOC MAC and freshness value | `REQ-CH-SEC-002`; spoofing / replay TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-TCS-005` replay and MAC mismatch test | `UC-TCS-003`, `UC-TCS-006` |
| `REQ-TCS-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` slip-threshold writes and `0x31` torque-interface routines unless UDS `0x27`/`0x29` authentication passes at standstill with zero drive demand *(assumption)* | `REQ-CH-SEC-004`; workshop safing | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-TCS-006` negative-response test | `UC-TCS-006` |
| `REQ-TCS-SEC-004` | SYS.2 | Block OTA activation while `TCS_ACTIVE` is set and log integrity violations to `ECU-SY-EDR` / IDS | `REQ-CH-SEC-003`; UN R156 safe-state gate | ASIL-D / SEC-P1 | `REQ-CH-SEC-003` | `ATP-TCS-003` OTA inhibition test | `UC-TCS-006` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-TCS-006` UDS conformance | `UC-TCS-006` |
| `REQ-TCS-DIA-002` | SWE.1 | Latch DTC plus freeze frame and drive yellow TCS/ESC telltale for wheel-speed plausibility, drive-slip misestimate, stale torque request, differential-brake fault, E2E/SecOC loss and lost powertrain communication | `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-TCS-004` fault-injection matrix | `UC-TCS-005` |
| `REQ-TCS-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for torque-interface plausibility and slip estimator self-check only under authenticated standstill safing *(DTC hex families illustrative)* | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-TCS-007` routine abort test | `UC-TCS-006` |
| `REQ-TCS-DIA-004` | SYS.2 | Report RXSWIN, part number and calibration-signature DIDs for `ECU-SY-VHM` / `ECU-SY-UCM` campaign gating | `REQ-CH-DIA-005`, UN R156 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-TCS-003` RXSWIN check | `UC-TCS-006` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, configure drive-slip targets and regen-truncation slew for `ECU-PT-VCU` / `ECU-PT-EAXLE` and preserve friction-blend continuity | `REQ-CH-VAR-001` | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-TCS-004` BEV launch and regen handback | `UC-TCS-004` |
| `REQ-TCS-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, accept ADS torque-limiting requests only via `ECU-CH-VDC` with E2E + SecOC and cancel on ODD or confidence loss | `REQ-CH-VAR-002`, ISO 21448:2022 | ASIL-D / P0 | `REQ-CH-VAR-002` | `STP-TCS-008` SOTIF trigger injection | `UC-TCS-003` |
| `REQ-TCS-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure UN R13 ABS/ESC concurrent traction parameters through signed variant coding | `REQ-CH-VAR-003`; [UN R13 Rev.9](https://unece.org/sites/default/files/2024-03/R013r9e.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-TCS-005` heavy-vehicle traction test | `UC-TCS-001` |
| `REQ-TCS-VAR-004` | SWE.2 / SWE.3 | Preserve one signed variant-coding source of truth so a packaging merge into `ECU-CH-EBCM` never drops safety goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004` | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-TCS-008` variant-matrix audit | `UC-TCS-006` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-IF-001` | SYS.2 / SWE.2 | Protect wheel-speed, accelerator and powertrain-torque PDUs with AUTOSAR E2E Profile 5 (CRC-16 0x1021, 8-bit counter, implicit 16-bit Data ID) and VDC/IMU PDUs with Profile 4 (CRC-32P4 0x1F4ACFB13, 16-bit counter, 32-bit Data ID), little-endian encoding | [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; `REQ-CH-IF-001` | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-TCS-005` CRC/counter/timeout injection | `UC-TCS-001`, `UC-TCS-003` |
| `REQ-TCS-IF-002` | SWE.1 | Publish `CH_TCS_TorqueCut` (Nm, non-negative truncation magnitude), `CH_TCS_BrakeDiff` (bar), `CH_TCS_SlipTarget` (ratio) and `CH_TCS_Active` (bool) with explicit units, scaling and timeout supervision | D2 §6 `ECU-CH-TCS` signal list | ASIL-D / P0 | `REQ-CH-IF-003` | `ITP-TCS-002` signal matrix check | `UC-TCS-001`, `UC-TCS-002` |
| `REQ-TCS-IF-003` | SWE.1 | Sense `CH_WSS_1..4` (rad/s), `CH_PT_TorqueAvail` (Nm) and `CH_PT_RegenAvail` (bool) with E2E P05; on powertrain timeout > 20 ms *(illustrative)* zero the torque-cut request | `REQ-CH-IF-003`, `REQ-CH-IF-001` | ASIL-D / P0 | `REQ-CH-IF-003` | `STP-TCS-004` powertrain timeout injection | `UC-TCS-005` |
| `REQ-TCS-IF-004` | SWE.2 | Accept VDC / ADS stability and torque-limit requests only with valid E2E + SecOC and heartbeat <= 100 ms *(illustrative)*; on loss cancel external request without cancelling driver demand | `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-TCS-008` heartbeat loss | `UC-TCS-003` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot cause spurious torque-cut or differential-brake requests | `REQ-CH-ENV-001`; UN R13-H Annex 6 §4.3 EMC principle | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-TCS-009` EMC chamber | `UC-TCS-005` |
| `REQ-TCS-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without corrupting calibration or issuing unsafe torque/brake commands | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-TCS-010` supply transient bench | `UC-TCS-005` |
| `REQ-TCS-ENV-003` | SYS.2 / HWE | Feed TCS critical rail from `PWR-LV-CRITICAL` independent of comfort shedding; one eFuse trip shall never remove both TCS arbitration and ABS/ESC differential-brake execution | `REQ-CH-ENV-003` | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-TCS-005` power fault injection | `UC-TCS-003`, `UC-TCS-005` |
| `REQ-TCS-ENV-004` | HWE / SWE.1 | Thermally derate differential-brake duty above 105 C board temperature *(illustrative)* while preserving driver propulsion and service braking | `REQ-CH-ENV-004` | ASIL-D / P1 | `REQ-CH-ENV-004` | `ATP-TCS-006` thermal soak | `UC-TCS-001` |

---
