# ECU-CH-RWS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-rws.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-rws.md).

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-FUN-001` | SYS.1 / SWE.1 | Execute speed-dependent rear-wheel angle requests from `ECU-CH-VDC` / ESP within a hazard-derived angle and rate envelope | `UC-CH-008`; [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en) | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-006`, `UC-CH-008` | `ATP-RWS-001` handling track; `STP-RWS-001` HIL | `UC-RWS-001`, `UC-RWS-002` |
| `REQ-RWS-FUN-002` | SWE.1 / SWE.3 | Enforce the FTT-derived angle limit so that fault detection and rear-angle stop fit the **113 ms combined budget** (13 ms actuator FTT + 100 ms ESP FTT) and yaw-rate change stays below calibrated bounds (< 5 deg/s below 50 km/h, < 3 deg/s above 50 km/h *(assumption)*) | [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en); [web-evidence §3](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 | `REQ-CH-FUN-006` | `ATP-RWS-002` yaw-rate envelope; `UTP-RWS-LIM-001` | `UC-RWS-002`, `UC-RWS-003` |
| `REQ-RWS-FUN-003` | SWE.1 / SWE.3 | Plausibilise two independent rear angle channels against each other, commanded angle, yaw-rate residual and lateral acceleration | `REQ-CH-IF-005`, dual-channel ASIL-D pattern | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-006` | `UTP-RWS-PLAUS-001`, `STP-RWS-003` | `UC-RWS-004` |
| `REQ-RWS-FUN-004` | SYS.2 / SWE.1 | Return rear wheels to passive-safe neutral angle and provide UN R79 Annex 4 warning on control cut-off, energy supply failure or external wiring break | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-006`, `REQ-CH-SAF-001` | `STP-RWS-004` ASE fault test; `ATP-RWS-003` 100 m / 80 km/h | `UC-RWS-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-PERF-001` | SYS.1 / SYS.2 | Detect an RWS safety-relevant fault and stop rear wheel turning within the **113 ms** combined ASIL-D reaction threshold (13 ms actuator FTT + 100 ms ESP FTT) at speeds where that threshold is adequate | [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-001`, `REQ-CH-PERF-003` | `STP-RWS-003` HIL latency measurement | `UC-RWS-004` |
| `REQ-RWS-PERF-002` | SYS.2 / SWE.2 | Run rear-angle position loop at 2–5 ms and plausibility supervision at 5–10 ms *(illustrative)* with bounded jitter and no task overrun under 80 % bus load *(illustrative)* | Actuator FTT 13 ms allocation | ASIL-D / P0 *(illustrative)* | `REQ-CH-PERF-003` | `ITP-RWS-002` OS trace and bus-load | `UC-RWS-001`, `UC-RWS-004` |
| `REQ-RWS-PERF-003` | SYS.1 | Satisfy UN R79 Annex 4 ASE failure test: 100 m radius circular drive at 80 km/h with no sudden significant change in vehicle behaviour and required warnings | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-FUN-006` | `ATP-RWS-003` track ASE test | `UC-RWS-004` |
| `REQ-RWS-PERF-004` | SYS.2 | Support rear angle typically +/-2.9° to +/-5° at high speed, up to +/-10° for low-speed manoeuvring variant, with rate >= 25 deg/s *(illustrative from cited academic/OEM studies)* | [web-evidence §1.3 and §3](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P1 *(illustrative)* | `REQ-CH-FUN-006` | `ATP-RWS-001` low/high speed sweep | `UC-RWS-001`, `UC-RWS-002` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-SAF-001` | SYS.1 / HAZ | `HAZ-RWS-001` unintended rear steering angle causes loss of directional stability; `HAZ-RWS-002` loss of rear angle authority produces sudden yaw change under ASE failure; mapped to `SG-CH-02` *(OEM HARA pending)* | HARA of unintended yaw torque | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `HAZ-CH-001` | `ATP-RWS-SYS1-001`, `STP-RWS-004` | `UC-RWS-004` |
| `REQ-RWS-SAF-002` | SYS.2 / HWE | ASIL-D hardware reference targets PMHF < 10 FIT, SPFM >= 99 %, LFM >= 90 % via lockstep core, dual angle channels, independent critical rail, end-stop/current feedback and watchdog | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-PERF-005`, `HWE-CH-001` | `STP-RWS-HWE-001` FMEDA + fault injection | `UC-RWS-004` |
| `REQ-RWS-SAF-003` | SWE.1 / SWE.3 | Dual-inverted rear-drive enable storage, independent monitor core check of dual angle divergence and yaw-rate residual, E2E verdict gate before any inverter enable | Defensive SSR pattern | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `SWE-CH-001` | `UTP-RWS-PLAUS-001`, `ITP-RWS-003` | `UC-RWS-004` |
| `REQ-RWS-SAF-004` | SYS.2 | Freedom from interference from QM rear comfort tasks through dedicated `EDGE-LOCAL` scheduling, hardware isolation and periodic E2E supervision | [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-005`, `G1` | `STP-RWS-005` interference test | `UC-RWS-004` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-SEC-001` | SYS.2 / HWE | HSM-rooted secure boot with signed A/B rollback-protected images before enabling rear steering inverter | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-RWS-006` tampered image test | `UC-RWS-004` |
| `REQ-RWS-SEC-002` | SWE.2 | Protect VDC/ESP rear angle requests with AUTOSAR E2E P04/P05 and SecOC MAC + freshness on the direct safety channel; periodic frames only, not event-triggered DDS alone | [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26; [web-evidence G8](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-004` | `ITP-RWS-005` replay/forgery injection | `UC-RWS-001`, `UC-RWS-005` |
| `REQ-RWS-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` angle-limit calibration and `0x31` neutral-learn routines unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is at standstill *(assumption)* | `REQ-CH-SEC-004`; ISO 14229-1:2026 `0x27` vs `0x29` | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-RWS-006` negative-response test | `UC-RWS-004` |
| `REQ-RWS-SEC-004` | SYS.2 | Block OTA activation while `RWS_ACTIVE` or `MRM` is active; log security events to `ECU-SY-EDR` / IDS | [UN R156 01 series](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-D / SEC-P1 | `REQ-CH-SEC-003` | `ATP-RWS-004` OTA inhibition | `UC-RWS-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 | `REQ-CH-DIA-001`; ISO 14229-1:2026 `0x27` + `0x29` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-RWS-006` UDS conformance | `UC-RWS-004` |
| `REQ-RWS-DIA-002` | SWE.1 | Latch DTC + freeze frame for dual rear-angle divergence, end-stop stall, inverter over-current, VDC request out of envelope, E2E/SecOC loss and lost communication; drive yellow RWS/ESC warning lamp per UN R79 Annex 4 | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26; `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-RWS-003` fault injection | `UC-RWS-004` |
| `REQ-RWS-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for rear-rack neutral learn, angle-sensor offset learn and end-stop check only under authenticated standstill safing | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-RWS-007` routine abort on motion | `UC-RWS-004` |
| `REQ-RWS-DIA-004` | SYS.2 | Report RXSWIN, part-number and angle-limit calibration-signature DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified steering software | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-RWS-004` RXSWIN check | `UC-RWS-004` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, coordinate rear steering angle limits with `ECU-PT-EAXLE` / `ECU-PT-AWD` torque-vectoring yaw authority through `ECU-CH-VDC` | `REQ-CH-VAR-001`; [web-evidence §1.3](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 *(illustrative)* | `REQ-CH-VAR-001` | `ATP-RWS-005` BEV yaw coordination | `UC-RWS-002` |
| `REQ-RWS-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable full rear-steer envelope and SOTIF ODD supervision of ADS/MRM lateral requests with 113 ms FTT check | `REQ-CH-VAR-002`, [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-VAR-002` | `STP-RWS-007` SOTIF trigger injection | `UC-RWS-005` |
| `REQ-RWS-VAR-003` | SYS.2 | In `VAR-CVAN-001`, disable or restrict RWS to neutral-only via signed variant coding *(assumption)* | `REQ-CH-VAR-003` | ASIL-D / P1 *(illustrative)* | `REQ-CH-VAR-003` | `ATP-RWS-006` variant regression | `UC-RWS-004` |
| `REQ-RWS-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth for angle-limit curves so a packaging or variant change never drops the 113 ms FTT argument or DTC ownership | `REQ-CH-VAR-004` | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-RWS-008` variant-matrix audit | `UC-RWS-004` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-IF-001` | SYS.2 / SWE.2 | Protect RWS CAN FD PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID) or Profile 4 (CRC-32P4, 16-bit counter, length, 32-bit Data ID), little-endian encoding and explicit MaxDeltaCounter | [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-RWS-005` CRC/counter injection | `UC-RWS-001`, `UC-RWS-005` |
| `REQ-RWS-IF-002` | SWE.1 | Accept `CH_VDC_RWS_AngleReq` (deg) only with valid E2E (+ SecOC for ADS path); heartbeat <= 100 ms *(illustrative and consistent with ESP 100 ms FTT)*; on timeout command neutral rear angle without removing front steering | [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-RWS-007` heartbeat loss | `UC-RWS-004`, `UC-RWS-005` |
| `REQ-RWS-IF-003` | SWE.2 | Publish `CH_RWS_AngleCmd` (deg), `CH_RWS_AngleAct_1/2` (deg), `CH_RWS_AngleLimit` (deg), `CH_RWS_State` (enum) with explicit units, integer scaling and timeout supervision | D2 §6 `ECU-CH-RWS` signal list | ASIL-D / P0 | `REQ-CH-IF-005`, D2 §6 | `ITP-RWS-002` signal matrix check | `UC-RWS-001`, `UC-RWS-002` |
| `REQ-RWS-IF-004` | HWE / SWE.1 | Supervise dual rear-angle sensor channels (independent CRC/counter or resolver channels) and inverter phase-current/end-stop inputs; divergence > calibrated threshold for > calibrated debounce *(illustrative)* commands neutral return | `REQ-CH-IF-005`, [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en) | ASIL-D / P0 | `REQ-CH-IF-005` | `UTP-RWS-PLAUS-001`, `STP-RWS-003` | `UC-RWS-004` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RWS-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot cause unintended rear rack motion or loss of dual angle reading; UN R79 Annex 4 external wiring break warning | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-RWS-008` EMC chamber | `UC-RWS-004` |
| `REQ-RWS-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without unintended rear angle motion or loss of calibration | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-RWS-009` supply transient bench | `UC-RWS-004` |
| `REQ-RWS-ENV-003` | SYS.2 / HWE | Feed RWS critical logic from `PWR-LV-CRITICAL` independent of comfort shedding; loss of actuator power must still command or mechanically permit return to neutral and raise UN R79 warning | `REQ-CH-ENV-003`; [web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-RWS-004` power-loss test | `UC-RWS-004` |
| `REQ-RWS-ENV-004` | HWE / SWE.1 | Thermally derate rear inverter above 105 C board temperature *(illustrative)* while preserving neutral-return capability; derate shall never increase yaw-rate limit beyond speed-dependent envelope | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-RWS-007` thermal soak | `UC-RWS-002`, `UC-RWS-004` |

---
