# ECU-CH-PED Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped.md).

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows follow the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-FUN-001` | SYS.1 / SWE.1 | Acquire two diverse pedal sensor channels and publish independent `CH_PED_Demand_a` (m/s²) and `CH_PED_Demand_b` (m/s²) with separate E2E Data IDs | D2 §6 `ECU-CH-PED` signal contract; `REQ-CH-IF-002` | ASIL-D / P0 | `REQ-CH-IF-002`, `UC-CH-001` | `ATP-PED-001` pedal rig; `UTP-PED-DUAL-001` | `UC-PED-001` |
| `REQ-PED-FUN-002` | SWE.1 / SWE.3 | Synthesise calibrated pedal force-travel feel via spring/damper and force-feedback motor in BBW mode, including regen-blend adaptation without altering deceleration demand | D2 §1.2; `REQ-CH-FUN-003` | ASIL-D *(demand)* / QM–ASIL-B *(feel actuator)* / P1 | `REQ-CH-FUN-003` | `ITP-PED-002` feel rig | `UC-PED-002`, `UC-PED-003` |
| `REQ-PED-FUN-003` | SWE.1 | On dual-channel divergence, stuck sensor or feedback-motor fault, fail silent electronically and open the simulator isolation path to the hydraulic/independent backup brake path | D2 G2; `REQ-CH-SAF-001` | ASIL-D / P0 | `REQ-CH-SAF-001` | `STP-PED-002` fault injection | `UC-PED-004` |
| `REQ-PED-FUN-004` | SWE.1 | Gate ADS active-pedal requests on ODD validity, E2E/SecOC and SOTIF confidence; cancel active-pedal authority on confidence loss while preserving driver demand | ISO 21448:2022; `REQ-CH-SAF-004` | ASIL-D / P0 | `REQ-CH-FUN-004`, `REQ-CH-VAR-002` | `STP-PED-004` SOTIF trigger injection | `UC-PED-005` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-PERF-001` | SYS.2 / SWE.2 | Run dual-demand task at <= 10 ms and feel loop at 5 ms *(illustrative)* with bounded jitter and no overrun; CAN FD dual pedal cycle < 10 ms *(illustrative 01c backlog item)* | D2 §3 quantitative envelope; web-evidence G11 per-goal FTTI | ASIL-D / P0 | `REQ-CH-PERF-003` | `ITP-PED-003` OS timing and bus trace | `UC-PED-001` |
| `REQ-PED-PERF-002` | SYS.1 / SWE.3 | Detect and react to pedal-channel divergence or stuck sensor within 10–20 ms FTTI *(illustrative)* before unsafe demand persists | `SG-CH-PED-001/002` FTTI budget *(assumption)* | ASIL-D / P0 | `REQ-CH-SAF-001` | `STP-PED-002` HIL fault injection | `UC-PED-004` |
| `REQ-PED-PERF-003` | SYS.1 | Support full autonomous pressure build of about 120 ms in integrated electromechanical booster variants *(source-quoted production envelope)* with pedal feel matching driver expectation | [Bosch press kit](https://www.bosch-presse.de/pressportal/de/media/pressemappen/press_kit_180288_en.pdf), accessed 2026-12-26; D2 §3 `[R16]` | ASIL-D / P1 | `REQ-CH-PERF-001` | `ATP-PED-002` booster/pedal integration | `UC-PED-002`, `UC-PED-003` |
| `REQ-PED-PERF-004` | SYS.2 | Provide electrical energy reserve monitoring interface to EBCM/BBW supporting 8 full applications plus 9th secondary under ETBS | [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-001` | `ATP-PED-003` ETBS warning-ladder integration | `UC-PED-004` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-SAF-001` | SYS.1 | `SG-CH-PED-001`: prevent loss of driver brake demand; `SG-CH-PED-002`: prevent unintended brake demand; FTTI 10–20 ms *(illustrative)*; safe state = fail-silent electronic demand plus hydraulic/independent backup path and yellow warning | HARA of loss/unintended deceleration *(assumption)* | ASIL-D / P0 | `REQ-CH-SAF-001`, `HAZ-CH-PED-001` | `ATP-PED-001`, `STP-PED-002` | `UC-PED-004` |
| `REQ-PED-SAF-002` | SYS.2 / HWE | Achieve ASIL-D hardware targets PMHF under 10 FIT, SPFM >= 99 percent, LFM >= 90 percent using lockstep core, diverse sensor AFEs, dual-inverted demand enable, independent watchdog and critical supply | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-002`, `REQ-CH-PERF-005` | `STP-PED-005` FMEDA and fault injection | `UC-PED-004` |
| `REQ-PED-SAF-003` | SWE.1 / SWE.3 | Dual-inverted electronic-demand enable words, independent monitor-core cross-check of channel A/B divergence and travel/force plausibility before publishing any demand | ISO 26262-6/9 defensive and FFI patterns | ASIL-D / P0 | `REQ-CH-SAF-001`, `MOD-CH-001` | `UTP-PED-SAF-001`, `ITP-PED-003` | `UC-PED-001`, `UC-PED-004` |
| `REQ-PED-SAF-004` | SYS.2 | Prevent shared 12 V eFuse or booster supply fault from removing both electronic demand and backup hydraulic path; verify DFA before claiming `B(D)+B(D)` with `ECU-CH-BBW-RED` | [ISO 26262-9:2018 Table 1 and Clause 7](https://www.iso.org/standard/68391.html), accessed 2026-12-26; D2 G2, G13 | ASIL-D / P0 | `REQ-CH-SAF-005`, `REQ-CH-ENV-003` | `STP-PED-006` supply FMEA and DFA | `UC-PED-004` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images, rollback protection and signed pedal-feel/variant calibration before electronic demand is enabled | UN R155 / [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-PED-007` unsigned-image test | `UC-PED-006` |
| `REQ-PED-SEC-002` | SYS.2 / SWE.2 | Protect `CH_PED_Demand_a/b` PDUs with AUTOSAR E2E Profile 5 and distinct Data IDs; protect ADS active-pedal requests with SecOC MAC and freshness | `REQ-CH-SEC-002`, spoofing/replay TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-PED-004` replay/MAC mismatch | `UC-PED-005` |
| `REQ-PED-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` feel-map writes and `0x31` sensor zero-learn routines unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is stationary with pedal released *(assumption)* | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); `REQ-CH-SEC-004` | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-PED-005` negative-response test | `UC-PED-006` |
| `REQ-PED-SEC-004` | SYS.2 | Block OTA activation while `DEMAND_ACTIVE`, `FEEL_ACTIVE` or `ACTIVE_PEDAL` is set; report RXSWIN and calibration-signature DIDs to `ECU-SY-VHM` / `ECU-SY-UCM` | UN R156 01 series (in force 2026-06-04) | ASIL-D / SEC-P1 | `REQ-CH-SEC-003`, `REQ-CH-DIA-005` | `ATP-PED-004` OTA inhibition test | `UC-PED-006` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-PED-005` UDS conformance | `UC-PED-006` |
| `REQ-PED-DIA-002` | SWE.1 | Store DTC plus freeze frame for channel A/B divergence, stuck sensor, sensor open/short, force-feedback motor fault, isolation-solenoid fault, E2E/SecOC loss and lost communication; drive yellow brake warning | D2 §6 `ECU-CH-PED` failure modes; `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-PED-002` fault injection | `UC-PED-004` |
| `REQ-PED-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for dual sensor zero learn, travel-force characterisation and isolation-valve function test only under authenticated workshop safing | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-PED-006` routine test | `UC-PED-006` |
| `REQ-PED-DIA-004` | SYS.2 | Report RXSWIN, part-number, calibration-signature and pedal-channel-status DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified brake-demand software | `REQ-CH-DIA-005`, UN R156 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-PED-004` RXSWIN check | `UC-PED-006` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, bind the signed pedal-feel map to the integrated electromechanical booster / IPB variant, with 0.2–0.3 g regen-blend feel adaptation and hydraulic fallback | `REQ-CH-VAR-001`; D2 §1.2 `[R16]`–`[R19]` | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-PED-005` BEV feel/blend validation | `UC-PED-002`, `UC-PED-003` |
| `REQ-PED-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable authenticated ADS active-pedal mode with ISO 21448:2022 SOTIF confidence cancellation and immediate driver-feel restoration | `REQ-CH-VAR-002` | ASIL-D / P0 | `REQ-CH-VAR-002`, `REQ-CH-SAF-004` | `STP-PED-004` SOTIF trigger injection | `UC-PED-005` |
| `REQ-PED-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure commercial-vehicle force-travel curve, sensor ranges and ETBS warning interaction via signed variant coding | `REQ-CH-VAR-003` | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-PED-006` commercial vehicle test | `UC-PED-001`, `UC-PED-004` |
| `REQ-PED-VAR-004` | SWE.2 / SWE.3 | Preserve one signed variant-coding source of truth so co-packaging with `ECU-CH-BBW` or `ECU-CH-EBCM` never drops PED safety goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004`, D2 G1 | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-PED-007` variant-matrix audit | `UC-PED-006` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-IF-001` | SYS.2 / SWE.2 | Protect dual pedal-demand PDUs with AUTOSAR E2E Profile 5 (8-bit counter, 16-bit CRC poly 0x1021, implicit 16-bit Data ID, 3-byte overhead) using two distinct Data IDs; use Profile 4 only for high-integrity supervision PDUs where payload permits | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; D2 G9 | ASIL-D / P0 | `REQ-CH-IF-001`, `REQ-CH-IF-002` | `ITP-PED-004` CRC/counter injection | `UC-PED-001`, `UC-PED-005` |
| `REQ-PED-IF-002` | SWE.2 / SWE.3 | Budget 64-byte CAN FD frames: P05 uses 3 bytes leaving up to 61 bytes; P04 uses 12 bytes leaving up to 52 bytes before SecOC freshness/MAC; 8-byte Classic CAN frames shall use P05 only (5 bytes user data) and never P04 *(illustrative frame size)* | D2 G9; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-IF-001`, D2 G9 | `ITP-PED-008` bus-load and payload audit | `UC-PED-001` |
| `REQ-PED-IF-003` | SWE.1 | Publish `CH_PED_Demand_a` (m/s²), `CH_PED_Demand_b` (m/s²), `CH_PED_FeedbackTrq` (Nm), `CH_PED_Travel` (mm) and `CH_PED_BackupReq` (bool) with explicit units, integer scaling and MaxDeltaCounter/timeout supervision | D2 §6 `ECU-CH-PED` signal list | ASIL-D / P0 | `REQ-CH-IF-002`, D2 §6 | `ITP-PED-002` signal matrix check | `UC-PED-001`, `UC-PED-004` |
| `REQ-PED-IF-004` | SWE.1 | Accept ADS active-pedal and regen-availability PDUs only with valid E2E + SecOC and heartbeat <= 100 ms *(illustrative)*; on timeout cancel ADS authority or regen feel adaptation only | `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-PED-004` heartbeat loss | `UC-PED-003`, `UC-PED-005` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PED-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot create phantom pedal demand or disable the fallback isolation path | UN R13-H Annex 6 §4.3 UN R10 reference | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-PED-008` EMC chamber | `UC-PED-004` |
| `REQ-PED-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, 6 V cold-crank dip *(illustrative)* and jump-start without losing NvM calibration or entering an unsafe demand state | `REQ-CH-ENV-002`; 9.8–16 V production booster envelope `[R16]` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-PED-009` supply transient bench | `UC-PED-004` |
| `REQ-PED-ENV-003` | SYS.2 / HWE | Feed PED critical rail from `PWR-LV-CRITICAL` independent of comfort shedding; one eFuse trip shall never remove both PED demand and `ECU-CH-BBW-RED` backup actuator power | `REQ-CH-ENV-003`, D2 G2/G13 | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-PED-006` supply FMEA | `UC-PED-004` |
| `REQ-PED-ENV-004` | HWE / SWE.1 | Thermally derate force-feedback motor current above calibrated motor temperature *(illustrative)* while keeping the pedal-to-hydraulic mechanical fallback unobstructed | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-PED-007` thermal soak | `UC-PED-002`, `UC-PED-004` |

---
