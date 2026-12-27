# ECU-CH-HSA Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hsa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hsa.md).

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-FUN-001` | SYS.1 / SWE.1 | Hold service brake pressure at grade standstill when driver releases brake pedal before drive torque is established | `UC-CH-003` rollback prevention | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-003`, `UC-CH-003` | `ATP-HSA-001` 20 % grade track; `STP-HSA-001` HIL | `UC-HSA-001`, `UC-HSA-002` |
| `REQ-HSA-FUN-002` | SWE.1 / SWE.3 | Compute gradient estimate from longitudinal acceleration, wheel-speed derivative and ESC pressure feedback, and inhibit HSA within calibrated flat-ground deadband | Avoid nuisance hold on level road | ASIL-D / P1 *(illustrative)* | `REQ-CH-FUN-003` | `UTP-HSA-GRADE-001`, `ITP-HSA-001` | `UC-HSA-003` |
| `REQ-HSA-FUN-003` | SWE.1 / SWE.3 | Release hold progressively once drive torque exceeds grade-dependent launch hysteresis, with bounded ramp rate to avoid brake-drive fighting or rollback | `UC-CH-003` launch smoothness | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-003`, `REQ-CH-IF-003` | `ATP-HSA-002` grade launch; `UTP-HSA-REL-001` | `UC-HSA-001` |
| `REQ-HSA-FUN-004` | SYS.2 / SWE.1 | On any safety-relevant fault, immediately release HSA hold and preserve normal service braking and `ECU-CH-EPB` parking hold availability | Fail-safe to conventional braking | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `REQ-CH-FUN-005` | `STP-HSA-003` fault injection | `UC-HSA-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-PERF-001` | SYS.1 | Limit standstill rollback to <= 0.05 m on a 20 % gradient during brake-to-drive transition *(illustrative target pending OEM calibration)* | `REQ-CH-FUN-003` acceptance criterion | ASIL-D / P0 *(illustrative)* | `REQ-CH-FUN-003` | `ATP-HSA-001` grade instrumented run | `UC-HSA-001`, `UC-HSA-002` |
| `REQ-HSA-PERF-002` | SYS.2 / SWE.2 | Detect and react to a safety-relevant HSA fault within a **hazard-derived FTTI** *(illustrative 40–80 ms from grade and driveline response)* with FDTI/FRTI allocation, not a blanket 20 ms budget | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-001`, `REQ-CH-PERF-003` | `STP-HSA-003` HIL fault injection timing | `UC-HSA-004` |
| `REQ-HSA-PERF-003` | SWE.2 | Run HSA supervision at 10 ms and delegate valve commands to the 2–5 ms ESC pressure loop *(illustrative)*; no task overrun under 80 % bus load *(illustrative)* | Bounded jitter inside ESC/EBCM task set | ASIL-D / P0 *(illustrative)* | `REQ-CH-PERF-003` | `ITP-HSA-002` OS trace and bus load | `UC-HSA-001`, `UC-HSA-004` |
| `REQ-HSA-PERF-004` | SYS.1 | Preserve UN R13-H Type-0 6.43 m/s² and <= 0.6 s worst-axle service brake response whenever HSA hold is active or released | [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-PERF-001` | `ATP-HSA-003` mixed HSA + service braking run | `UC-HSA-001`, `UC-HSA-004` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-SAF-001` | SYS.1 / HAZ | `HAZ-HSA-001` unintended persistent hold causes unintended deceleration/drivability loss; `HAZ-HSA-002` premature release on grade causes rollback; map to `SG-CH-01/02` *(OEM HARA pending)* | HARA of grade launch | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `HAZ-CH-001` | `ATP-HSA-SYS1-001`, `STP-HSA-003` | `UC-HSA-001`, `UC-HSA-004` |
| `REQ-HSA-SAF-002` | SYS.2 / HWE | Dual-inverted hold-enable storage, independent watchdog and ESC pressure feedback plausibility; ASIL-D hardware reference targets PMHF < 10 FIT, SPFM >= 99 %, LFM >= 90 % *(item-level, not automatic decomposition credit)* | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-002`, `HWE-CH-001` | `STP-HSA-HWE-001` FMEDA + bit-flip injection | `UC-HSA-004` |
| `REQ-HSA-SAF-003` | SWE.1 / SWE.3 | Reject hold arming when grade estimate, standstill flag, dual pedal channels or pressure feedback are implausible; fail-safe branch clears both enable words and reports Dem | Defensive SSR pattern | ASIL-D / P0 *(illustrative)* | `REQ-CH-SAF-001`, `SWE-CH-001` | `UTP-HSA-HOLD-001`, `ITP-HSA-003` | `UC-HSA-004` |
| `REQ-HSA-SAF-004` | SYS.2 | Freedom from interference from QM comfort tasks and zonal bus flooding through hardware-isolated `SAFETY-ISLAND` tasks and E2E timeout supervision | [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-005`, `G1` | `STP-HSA-005` interference test | `UC-HSA-004` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-SEC-001` | SYS.2 / HWE | HSM-rooted secure boot with signed A/B images and rollback protection on the host ESC/EBCM partition before enabling HSA hold | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-HSA-006` tampered image negative test | `UC-HSA-004` |
| `REQ-HSA-SEC-002` | SWE.2 | Protect grade, wheel-speed, pedal and drive-torque PDUs with AUTOSAR E2E P04/P05; protect ADS standstill hold requests with SecOC MAC + freshness at gateway boundary | [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-HSA-005` replay and CRC fault injection | `UC-HSA-005` |
| `REQ-HSA-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` HSA calibration writes and `0x31` hold tests unless UDS `0x27` SecurityAccess or `0x29` Authentication passes *and* vehicle is at standstill with park brake applied *(assumption)* | `REQ-CH-SEC-004`; workshop safing; ISO 14229-1:2026 distinguishes `0x27` from `0x29` | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-HSA-006` negative-response test | `UC-HSA-004` |
| `REQ-HSA-SEC-004` | SYS.2 | Block OTA activation while `HSA_HOLD` or `ABS_ACTIVE`/`ESC_ACTIVE` is set; log cyber events to `ECU-SY-EDR` / IDS | [UN R156 01 series](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-D / SEC-P1 | `REQ-CH-SEC-003` | `ATP-HSA-004` OTA inhibition test | `UC-HSA-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001`; ISO 14229-1:2026 `0x27` + `0x29` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-HSA-006` UDS conformance | `UC-HSA-004` |
| `REQ-HSA-DIA-002` | SWE.1 | Latch DTC + freeze frame for grade/IMU implausibility, wheel-speed divergence, pressure-sensor fault, E2E loss and stuck-hold timeout; drive yellow HSA/ESC warning lamp | `REQ-CH-DIA-002`; `UC-CH-012` | ASIL-D / P0 *(illustrative)* | `REQ-CH-DIA-002` | `STP-HSA-003` fault injection matrix | `UC-HSA-004` |
| `REQ-HSA-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for grade-offset learn and hold-release hysteresis verification only under authenticated standstill safing | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-HSA-007` routine abort on motion | `UC-HSA-004` |
| `REQ-HSA-DIA-004` | SYS.2 | Report RXSWIN, part-number and calibration-signature DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified brake software | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-HSA-004` RXSWIN check | `UC-HSA-004` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, use `ECU-PT-VCU` / `ECU-PT-EAXLE` actual drive torque and regen availability for grade-dependent launch hysteresis | `REQ-CH-VAR-001` | ASIL-D / P0 *(illustrative)* | `REQ-CH-VAR-001` | `ATP-HSA-005` BEV grade launch | `UC-HSA-001` |
| `REQ-HSA-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, gate ADS standstill hold requests with SecOC + SOTIF ODD validity and cancel on low confidence | `REQ-CH-VAR-002`, [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26 | ASIL-D / P0 *(illustrative)* | `REQ-CH-VAR-002` | `STP-HSA-007` SOTIF trigger injection | `UC-HSA-005` |
| `REQ-HSA-VAR-003` | SYS.2 | In `VAR-CVAN-001`, parameterise grade hysteresis for heavy vehicle mass and trailer load via signed variant coding *(assumption)* | `REQ-CH-VAR-003` | ASIL-D / P1 *(illustrative)* | `REQ-CH-VAR-003` | `ATP-HSA-006` heavy grade test | `UC-HSA-001` |
| `REQ-HSA-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so the `ECU-CH-EBCM` packaging merge never drops HSA safety goals, DTCs or `Implements` traces | `REQ-CH-VAR-004`, [web-evidence G1](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-HSA-008` variant-matrix audit | `UC-HSA-004` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-IF-001` | SYS.2 / SWE.2 | Protect HSA-relevant CAN FD PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID) or Profile 4 (CRC-32P4, 16-bit counter, length, 32-bit Data ID), little-endian encoding on the ESC internal bus | [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-HSA-005` CRC/counter injection | `UC-HSA-001`, `UC-HSA-005` |
| `REQ-HSA-IF-002` | SWE.1 | Supervise dual pedal channels `CH_PED_Demand_a/b` (m/s²) with independent Data IDs; divergence > 10 % for > 30 ms *(illustrative)* inhibits electronic hold arming | `REQ-CH-IF-002` | ASIL-D / P0 | `REQ-CH-IF-002` | `UTP-HSA-HOLD-002` | `UC-HSA-004` |
| `REQ-HSA-IF-003` | SWE.2 | Publish `CH_HSA_GradeEst` (%), `CH_HSA_HoldCmd` (bar), `CH_HSA_ReleaseOk` (bool) and `CH_HSA_State` (enum) with explicit units, integer scaling and timeout supervision | D2 §6 `ECU-CH-HSA` signal list | ASIL-D / P0 | `REQ-CH-IF-005`, D2 §6 | `ITP-HSA-002` signal matrix check | `UC-HSA-001`, `UC-HSA-003` |
| `REQ-HSA-IF-004` | SWE.1 | Accept `CH_VCU_DriveTorqueAct` (Nm) and ADS standstill requests only with valid E2E (+ SecOC for ADS) and heartbeat <= 100 ms *(illustrative)*; on timeout cancel hold arming without cancelling driver braking | `REQ-CH-IF-003`, `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-003`, `REQ-CH-IF-004` | `STP-HSA-007` heartbeat loss | `UC-HSA-005` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HSA-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so conducted/radiated disturbance cannot cause unintended hold pressure or early release | UN R13-H Annex 6 §4.3 EMC requirement; `REQ-CH-ENV-001` | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-HSA-008` EMC chamber | `UC-HSA-004` |
| `REQ-HSA-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without unsafe valve state or NvM calibration loss | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-HSA-009` supply transient bench | `UC-HSA-004` |
| `REQ-HSA-ENV-003` | SYS.2 / HWE | Feed the merged ESC/EBCM HSA function from `PWR-LV-CRITICAL` independent of comfort shedding; one eFuse trip shall never remove both HSA hold and direct service braking | `REQ-CH-ENV-003` | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-HSA-004` eFuse fault injection | `UC-HSA-004` |
| `REQ-HSA-ENV-004` | HWE / SWE.1 | Thermally derate pump duty above 105 C board temperature *(illustrative)* while prioritising service braking and HSA safety over comfort; thermal shutdown never disables passive hydraulic braking | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-HSA-007` thermal soak | `UC-HSA-001`, `UC-HSA-004` |

---
