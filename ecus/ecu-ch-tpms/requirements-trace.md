# ECU-CH-TPMS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tpms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tpms.md).

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-FUN-001` | SYS.1 / SWE.1 | Receive wheel pressure and temperature UHF RF frames, correlate wheel IDs to corners and publish `CH_TPMS_Press_1..4` (kPa) and `CH_TPMS_Temp` | `UC-CH-010`; [web-evidence §1.6](../web-evidence/02-chassis-braking-dynamics.md) | QM / ASIL-B *(illustrative)* | `REQ-CH-DIA-003`, `REQ-CH-IF-005` | `ATP-TPMS-001` RF chamber; `STP-TPMS-001` HIL | `UC-TPMS-001`, `UC-TPMS-004` |
| `REQ-TPMS-FUN-002` | SYS.1 / SWE.1 | Evaluate market-selected low-pressure warning: FMVSS 138 25 % under cold placard or Table 1 MAP within 20 min; UN R64 20 % or 150 kPa puncture within 10 min and 20 % diffusion within 60 min cumulative; UN R141 20 % within 10 min with 150/220 kPa floor | [eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), [EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), [EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng), accessed 2026-12-26 | QM / P0 | `REQ-CH-DIA-003` | `ATP-TPMS-002` dual-market pressure ramp | `UC-TPMS-001`, `UC-TPMS-002` |
| `REQ-TPMS-FUN-003` | SWE.1 / SWE.3 | Detect malfunction affecting generation/transmission of control or response signals and illuminate the malfunction tell-tale within 10 min (UN R64) or FMVSS 138 window | [EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), accessed 2026-12-26 | QM / ASIL-B *(illustrative)* | `REQ-CH-DIA-002` | `STP-TPMS-003` RF loss injection | `UC-TPMS-003` |
| `REQ-TPMS-FUN-004` | SWE.1 / SWE.3 | Publish wheel-ID registry and tire-radius correction factor to `ECU-CH-ESC` / `ECU-CH-VDC`, defaulting to radius factor 1.0 and valid=false when registry is stale | `REQ-CH-IF-005`; [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P0 *(illustrative)* | `REQ-CH-IF-005`, `REQ-CH-FUN-002` | `ITP-TPMS-003` ESC/VDC integration; `STP-TPMS-004` | `UC-TPMS-005` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-PERF-001` | SYS.1 | FMVSS 138: low-pressure tell-tale within <= 20 min at 25 % under cold placard or MAP 140/160/200/240 kPa by tyre class | [eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), accessed 2026-12-26 | QM / P0 | `REQ-CH-DIA-003` | `ATP-TPMS-002` US ramp test | `UC-TPMS-002` |
| `REQ-TPMS-PERF-002` | SYS.1 | UN R64 / R141: puncture warning <= 10 min at 20 % or 150 kPa (C1) / 220 kPa (C2), diffusion <= 60 min cumulative at 20 %, malfunction <= 10 min; active from <= 40 km/h up to max design speed | [EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), [EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng), accessed 2026-12-26 | QM / P0 | `REQ-CH-DIA-003` | `ATP-TPMS-003` UN ramp and drive-cycle test | `UC-TPMS-001`, `UC-TPMS-003` |
| `REQ-TPMS-PERF-003` | SYS.2 / SWE.2 | Publish pressure/radius status on CAN FD at <= 1 s and bound wheel-ID registry staleness to <= 5 s *(illustrative; regulatory warning windows are minutes, not ms)* | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-IF-005`, `REQ-CH-PERF-003` | `ITP-TPMS-002` timing trace; `STP-TPMS-004` | `UC-TPMS-005` |
| `REQ-TPMS-PERF-004` | SWE.2 | Supervise wheel transmitter RF frame counter and debounce *(illustrative 2–10 s)* so single missed frames do not trigger nuisance warnings while sustained loss meets the 10 min malfunction window | [EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), accessed 2026-12-26 | QM / P1 *(illustrative)* | `REQ-CH-DIA-003` | `UTP-TPMS-RF-001`, `STP-TPMS-003` | `UC-TPMS-003` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-SAF-001` | SYS.1 / HAZ | `HAZ-TPMS-001` erroneous tire-radius correction biases ESC slip and VDC yaw models; `HAZ-TPMS-002` missing low-pressure warning increases tyre failure risk; **QM vs ASIL-B split pending OEM HARA (G6)** | [web-evidence G6 and G11](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | QM / ASIL-B / P0 *(illustrative)* | `REQ-CH-SAF-001`, `REQ-CH-IF-005` | `ATP-TPMS-SYS1-001`, `STP-TPMS-004` | `UC-TPMS-005` |
| `REQ-TPMS-SAF-002` | SYS.2 / HWE | If ASIL-B radius-correction path is claimed on `ZCU-RR`, provide MPU-backed coexistence evidence with QM zonal tasks; otherwise restrict TPMS output to QM warning only and keep ESC/VDC radius correction internal | [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-SAF-005`, `G4` | `STP-TPMS-005` MPU/FFI proof | `UC-TPMS-005` |
| `REQ-TPMS-SAF-003` | SWE.1 / SWE.3 | Enforce RF frame CRC, rolling counter and wheel-ID plausibility; on timeout or mismatch publish radius factor 1.0 with valid=false and report Dem | Defensive SSR pattern | ASIL-B / P0 *(illustrative)* | `REQ-CH-IF-005`, `SWE-CH-001` | `UTP-TPMS-RF-001`, `ITP-TPMS-003` | `UC-TPMS-003`, `UC-TPMS-005` |
| `REQ-TPMS-SAF-004` | SYS.2 | No direct braking/steering actuation authority; failure or cyber incident shall never modify ESC/VDC pressure or steering commands, only warning lamps and radius-correction validity | `G1`, `REQ-CH-SAF-005` | ASIL-B / P0 *(illustrative)* | `REQ-CH-SAF-005` | `STP-TPMS-004` fault/cyber injection | `UC-TPMS-005` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-SEC-001` | SYS.2 / HWE | HSM-rooted secure boot with signed rollback-protected images on `ZCU-RR` before publishing wheel-ID registry or radius correction | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-B / SEC-P0 | `REQ-CH-SEC-001` | `STP-TPMS-006` tampered image test | `UC-TPMS-004` |
| `REQ-TPMS-SEC-002` | SYS.2 / SWE.2 | Protect RF wheel frames with rolling counter/CRC and transmitter-specific ID; protect CAN FD pressure/wheel-ID PDUs with AUTOSAR E2E P05 and SecOC MAC + freshness at zonal gateway | [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26 | ASIL-B / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-TPMS-005` replay/spoof injection | `UC-TPMS-004`, `UC-TPMS-005` |
| `REQ-TPMS-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` wheel-ID registry writes and `0x31` relearn routines unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is at standstill *(assumption)* | `REQ-CH-SEC-004`; ISO 14229-1:2026 `0x27` vs `0x29` | ASIL-B / SEC-P0 | `REQ-CH-SEC-004` | `ITP-TPMS-006` negative-response test | `UC-TPMS-004` |
| `REQ-TPMS-SEC-004` | SYS.2 | Block OTA activation while TPMS warning or wheel-ID relearn is active; log security events to `ECU-SY-EDR` / IDS | [UN R156 01 series](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | SEC-P1 | `REQ-CH-SEC-003` | `ATP-TPMS-004` OTA inhibition | `UC-TPMS-004` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 | `REQ-CH-DIA-001`; ISO 14229-1:2026 `0x27` + `0x29` | QM / ASIL-B / P1 | `REQ-CH-DIA-001` | `ITP-TPMS-006` UDS conformance | `UC-TPMS-004` |
| `REQ-TPMS-DIA-002` | SWE.1 | Latch DTC + freeze frame for missing RF ID, low pressure, transmitter battery low, wheel-ID mismatch and lost communication with `C0750`–`C0765` / `U0121` families *(illustrative)*; drive low-pressure and malfunction tell-tales | `REQ-CH-DIA-002`; D2 §6 | QM / ASIL-B / P0 | `REQ-CH-DIA-002` | `STP-TPMS-003` fault injection | `UC-TPMS-003` |
| `REQ-TPMS-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for wheel-ID relearn, sensor auto-location and pressure-offset learn only under authenticated standstill safing; expose wheel-ID DID | `REQ-CH-DIA-003` | QM / ASIL-B / P1 | `REQ-CH-DIA-003` | `ITP-TPMS-007` relearn routine | `UC-TPMS-004` |
| `REQ-TPMS-DIA-004` | SYS.2 | Report RXSWIN, part-number and market-coding DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified TPMS software and regional variant coding | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | QM / P1 | `REQ-CH-DIA-005` | `ATP-TPMS-004` RXSWIN check | `UC-TPMS-004` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, select regional RF band (315/433 MHz *(illustrative)*) and EV tyre-load pressure map via signed coding without altering ESC/VDC braking core | [web-evidence G10](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | QM / ASIL-B / P1 | `REQ-CH-VAR-001`, `REQ-CH-VAR-005` | `STP-TPMS-007` market variant regression | `UC-TPMS-001` |
| `REQ-TPMS-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable wheel-set profiles (summer/winter) and auto-location with authenticated relearn | `REQ-CH-VAR-002`, `REQ-CH-VAR-005` | QM / ASIL-B / P1 | `REQ-CH-VAR-002` | `ATP-TPMS-005` wheel-set relearn | `UC-TPMS-004` |
| `REQ-TPMS-VAR-003` | SYS.2 | In `VAR-CVAN-001`, load FMVSS 138 Load Range C/D/E MAP 200/240 kPa and UN R141 C2 220 kPa thresholds plus stowed-spare policy per market | [eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), [EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng) | QM / P0 | `REQ-CH-VAR-003`, `REQ-CH-VAR-005` | `ATP-TPMS-006` heavy/market threshold test | `UC-TPMS-002` |
| `REQ-TPMS-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth for RF band, market regime and spare policy so regional variants never alter the ASIL-B radius-correction fallback | `REQ-CH-VAR-004` | ASIL-B / P0 *(illustrative)* | `REQ-CH-VAR-004` | `ITP-TPMS-008` variant-matrix audit | `UC-TPMS-005` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-IF-001` | SYS.2 / SWE.2 | Protect CAN FD TPMS PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID), little-endian byte order and explicit MaxDeltaCounter | [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-B / P0 | `REQ-CH-IF-001`, `REQ-CH-IF-005` | `ITP-TPMS-005` CRC/counter injection | `UC-TPMS-001`, `UC-TPMS-005` |
| `REQ-TPMS-IF-002` | HWE / SWE.1 | Wheel transmitter frames shall carry transmitter ID, rolling counter and CRC over regionally type-approved UHF band (315/433 MHz *(illustrative)*) with LF wake; reject replayed, duplicated or unknown-ID frames | [web-evidence §1.6 and G10](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | QM / ASIL-B / P0 | `REQ-CH-IF-005` | `UTP-TPMS-RF-001`, `ITP-TPMS-005` | `UC-TPMS-003` |
| `REQ-TPMS-IF-003` | SWE.2 | Publish `CH_TPMS_Press_1..4` (kPa), `CH_TPMS_Temp` (C), `CH_TPMS_WarnState` (enum), `CH_TPMS_RadiusFactor` (ratio) and `CH_TPMS_WheelIdValid` (bool) with explicit units, scaling and timeout supervision | D2 §6 `ECU-CH-TPMS` signal list | ASIL-B / P0 | `REQ-CH-IF-005`, D2 §6 | `ITP-TPMS-002` signal matrix check | `UC-TPMS-001`, `UC-TPMS-005` |
| `REQ-TPMS-IF-004` | SYS.2 / SWE.2 | Expose wheel-ID registry via UDS DID and service to `ECU-CH-ESC` / `ECU-CH-VDC`; on E2E timeout publish radius factor 1.0 and valid=false | `REQ-CH-IF-005` | ASIL-B / P0 *(illustrative)* | `REQ-CH-IF-005` | `ITP-TPMS-003` ESC/VDC integration | `UC-TPMS-005` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TPMS-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions for receiver and wheel transmitters so RF disturbance cannot suppress warnings or create false pressure readings; UN R64 requires UN R10 compliance | [EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), accessed 2026-12-26 | QM / ASIL-B / P0 | `REQ-CH-ENV-001` | `STP-TPMS-008` EMC chamber | `UC-TPMS-003` |
| `REQ-TPMS-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without losing wheel-ID registry or NvM warning timers | `REQ-CH-ENV-002` | QM / ASIL-B / P0 | `REQ-CH-ENV-002` | `STP-TPMS-009` supply transient bench | `UC-TPMS-003` |
| `REQ-TPMS-ENV-003` | SYS.2 / HWE | Feed `ZCU-RR` TPMS receiver from zonal supply independent of `PWR-LV-CRITICAL`; TPMS loss shall never affect safety-island braking or steering | `REQ-CH-ENV-003`, `G1` | QM / ASIL-B / P0 | `REQ-CH-ENV-003` | `STP-TPMS-004` supply loss test | `UC-TPMS-005` |
| `REQ-TPMS-ENV-004` | HWE / SWE.1 | Qualify wheel transmitters from -40 to +125 C *(illustrative)* with temperature-compensated pressure threshold and transmitter battery supervision; maintain alive status in `OFF` mode per `REQ-CH-ENV-005` | `REQ-CH-ENV-004`, `REQ-CH-ENV-005` | QM / ASIL-B / P1 | `REQ-CH-ENV-004`, `REQ-CH-ENV-005` | `ATP-TPMS-007` thermal soak + quiescent test | `UC-TPMS-003` |

---
