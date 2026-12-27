# ECU-CH-ABS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-abs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-abs.md).

## 3. Mandatory Requirement Types (8 Types, 30 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-FUN-001` | SYS.1 / SWE.1 | Convert pedal demand into graduated service braking with repeated ABS full cycling on directly controlled wheels, never single-pulse modulation | UN R13-H Annex 6 §2.7 and §5.1 | ASIL-D / P0 | `REQ-CH-FUN-001`, `UC-CH-001` | `ATP-ABS-001` Annex 6 track; `STP-ABS-001` HIL low-mu | `UC-ABS-001` |
| `REQ-ABS-FUN-002` | SWE.1 / SWE.3 | Achieve adhesion utilisation epsilon >= 0.75 on surfaces of about 0.3 and 0.8 at 50 km/h, laden and unladen, for category 1 or 2 ABS | UN R13-H Annex 6 §5.2.1–5.2.5 (sourced) | ASIL-D / P0 | `REQ-CH-FUN-001` | `ATP-ABS-002` adhesion utilisation test | `UC-ABS-001` |
| `REQ-ABS-FUN-003` | SYS.1 / SWE.3 | Control directly controlled wheels so they do not lock on sudden full force at 40 km/h and high speed <= 120 km/h, and on high-to-low adhesion transitions | UN R13-H Annex 6 §5.3.1–5.3.2 | ASIL-D / P0 | `REQ-CH-FUN-001`, `UC-CH-001` | `ATP-ABS-003` split-mu and mu-jump track | `UC-ABS-002` |
| `REQ-ABS-FUN-004` | SWE.1 | Inhibit regenerative braking via `ECU-PT-VCU` during ABS cycling and hand back to friction without deceleration discontinuity | `REQ-CH-VAR-001`; regen interaction note in Annex 6 §5.2.5 footnote 6 | ASIL-D / P1 | `REQ-CH-VAR-001` | `ITP-ABS-004` BEV HIL blend | `UC-ABS-005` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-PERF-001` | SYS.1 | Deliver Type-0 M1 mean fully developed deceleration >= 6.43 m/s² at 100 km/h and worst-axle brake response <= 0.6 s | UN R13-H Annex 3 / §3.1.1 (sourced) | ASIL-D / P0 | `REQ-CH-FUN-001`, `REQ-CH-PERF-001` | `ATP-ABS-001` track and dyno | `UC-ABS-001` |
| `REQ-ABS-PERF-002` | SYS.2 / SWE.2 | Run wheel-speed pulse ISR at 1 ms and ABS phase control at 2–5 ms with bounded jitter and no task overrun *(illustrative)* | 10–20 ms FTTI budget *(illustrative)* | ASIL-D / P0 | `REQ-CH-PERF-003` | `ITP-ABS-002` OS timing trace; `STP-ABS-002` CPU load injection | `UC-ABS-001` |
| `REQ-ABS-PERF-003` | SYS.1 / SWE.1 | Detect sensor anomaly not later than 10 km/h, or 15 km/h where non-rotation of a wheel delays verification | UN R13-H Annex 6 §4.1.1 (sourced) | ASIL-D / P0 | `REQ-CH-DIA-002` | `ATP-ABS-004` sensor-anomaly drive test | `UC-ABS-004` |
| `REQ-ABS-PERF-004` | SYS.1 | Maintain ABS performance during Annex 6 §5.1 full cycling, then four stationary full actuations, with secondary braking available on the fifth | UN R13-H Annex 6 §5.1.1–5.1.2 (sourced) | ASIL-D / P0 | `REQ-CH-PERF-004` | `ATP-ABS-005` energy-consumption bench and track | `UC-ABS-003` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-SAF-001` | SYS.1 | `SG-CH-01` prevent unintended loss of service braking; FTTI 10–20 ms *(illustrative)*; safe state = de-energise modulation solenoids, retain passive hydraulic braking, illuminate yellow warning | HARA pending; `REQ-CH-SAF-001` | ASIL-D / P0 | `REQ-CH-SAF-001`, `HAZ-CH-001` | `ATP-ABS-006`, `STP-ABS-003` | `UC-ABS-004` |
| `REQ-ABS-SAF-002` | SYS.2 / HWE | Achieve ASIL-D hardware reference targets PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % with lockstep core pair, dual-rail monitoring, current-mode wheel inputs and solenoid current feedback | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; decomposition `B(D)+B(D)` only with proven independence | ASIL-D / P0 | `REQ-CH-SAF-001`, `REQ-CH-PERF-005` | `STP-ABS-004` FMEDA and fault injection | `UC-ABS-004` |
| `REQ-ABS-SAF-003` | SWE.1 / SWE.3 | Gate every solenoid and pump drive on dual-inverted enable words, E2E CRC/counter verdict, wheel plausibility and current feedback; never permit a manual ABS disconnect device | UN R13-H Annex 6 §4.4 (sourced); ISO 26262-6 defensive pattern | ASIL-D / P0 | `REQ-CH-SAF-003`, `MOD-CH-001` | `UTP-ABS-MOD-001`, `ITP-ABS-003` | `UC-ABS-001`, `UC-ABS-004` |
| `REQ-ABS-SAF-004` | SYS.2 | Under a single electrical failure affecting only ABS, preserve >= 80 % Type-0 performance (5.15 m/s² and `0.1 v + 0.0075 v²`) and pair it with the specific yellow optical warning | UN R13-H Annex 6 §4.1 and §4.2 (sourced) | ASIL-D / P0 | `REQ-CH-SAF-001` | `ATP-ABS-007` single-failure braking run | `UC-ABS-004` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images and rollback protection before enabling modulation solenoids | UN R155 / ISO/SAE 21434 against malicious ABS calibration | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-ABS-005` signed/unsigned image test | `UC-ABS-006` |
| `REQ-ABS-SEC-002` | SYS.2 / SWE.2 | Protect wheel-speed and pedal PDUs with AUTOSAR E2E P05 and VDC/ADS PDUs with P04 + SecOC MAC and freshness at the gateway boundary | `REQ-CH-SEC-002`; spoofing/replay TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-ABS-005` replay and CRC fault injection | `UC-ABS-005`, `UC-ABS-006` |
| `REQ-ABS-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` calibration writes and `0x31` actuator routines unless UDS `0x27`/`0x29` authentication passes and vehicle is at standstill with no ABS active | `REQ-CH-SEC-004`; workshop safing *(assumption)* | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-ABS-006` negative response test | `UC-ABS-006` |
| `REQ-ABS-SEC-004` | SYS.2 | Block OTA activation while `ABS_ACTIVE` is set; log integrity failures to `ECU-SY-EDR` / IDS and inhibit unauthenticated bus flooding from affecting the ABS task | `REQ-CH-SEC-003`, `REQ-CH-SEC-005`; UN R156 safe-state gate | ASIL-D / SEC-P1 | `REQ-CH-SEC-003`, `REQ-CH-SEC-005` | `ATP-ABS-008` OTA inhibition; `STP-ABS-006` bus-off test | `UC-ABS-006` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-ABS-006` UDS conformance | `UC-ABS-006` |
| `REQ-ABS-DIA-002` | SWE.1 | Latch DTC plus freeze frame and drive the yellow ABS warning for wheel-speed open/short and plausibility, valve electrical faults, pump stall or over-temperature, E2E/SecOC loss and lost communication | UN R13-H Annex 6 §4.1 (sourced); `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-ABS-003` fault-injection matrix | `UC-ABS-004` |
| `REQ-ABS-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for inlet/outlet valve self-test and pump prime only under authenticated standstill safing *(all hex DTC families illustrative pending OEM matrix)* | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-ABS-007` routine and abort test | `UC-ABS-006` |
| `REQ-ABS-DIA-004` | SYS.2 | Report RXSWIN, part number and signed calibration-signature DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified braking software | `REQ-CH-DIA-005`, UN R156 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-ABS-008` RXSWIN check | `UC-ABS-006` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, coordinate regen-to-friction cut-out with `ECU-PT-VCU` and dual `ECU-CH-PED` demand while retaining hydraulic ABS | `REQ-CH-VAR-001` | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-ABS-009` BEV regen handback | `UC-ABS-005` |
| `REQ-ABS-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, accept ADS deceleration requests only via `ECU-CH-VDC` with E2E P04 + SecOC, and cancel on ODD or confidence loss | `REQ-CH-VAR-002`, ISO 21448:2022 | ASIL-D / P0 | `REQ-CH-VAR-002` | `STP-ABS-007` SOTIF trigger injection | `UC-ABS-002` |
| `REQ-ABS-VAR-003` | SYS.2 | In `VAR-CVAN-001`, select UN R13 Annex 13 ABS category 1/2/3 parameters through signed variant coding | `REQ-CH-VAR-003`; [UN R13 Rev.9](https://unece.org/sites/default/files/2024-03/R013r9e.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-ABS-010` heavy-vehicle ABS test | `UC-ABS-001` |
| `REQ-ABS-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so packaging merge into `ECU-CH-EBCM` never drops safety goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004` | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-ABS-008` variant-matrix audit | `UC-ABS-006` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-IF-001` | SYS.2 / SWE.2 | Protect wheel-speed and pedal PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID, 3-byte overhead) and IMU/VDC PDUs with Profile 4 (CRC-32P4 poly 0x1F4ACFB13, 16-bit counter, 16-bit length, 32-bit explicit Data ID, 12-byte overhead), little-endian encoding | [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; `REQ-CH-IF-001` | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-ABS-005` CRC/counter/timeout injection | `UC-ABS-001`, `UC-ABS-005` |
| `REQ-ABS-IF-002` | SWE.1 | Supervise dual pedal channels `CH_PED_Demand_a/b` (m/s²) with independent E2E Data IDs; divergence > 10 % for > 30 ms *(illustrative)* sets plausibility fault and degrades to conservative demand | `REQ-CH-IF-002` | ASIL-D / P0 | `REQ-CH-IF-002` | `UTP-ABS-WSS-003`, `STP-ABS-003` | `UC-ABS-001`, `UC-ABS-004` |
| `REQ-ABS-IF-003` | SWE.2 | Publish `CH_WSS_1..4` (rad/s), `CH_ABS_Slip_1..4` (ratio), `CH_ABS_ValveCmd` (duty %), `CH_ABS_Active` (bool) and `CH_ABS_RegenInhibit` (bool) with explicit units, scaling and timeout supervision | D2 §6 `ECU-CH-ABS` signal list | ASIL-D / P0 | `REQ-CH-IF-003` | `ITP-ABS-002` signal matrix audit | `UC-ABS-001`, `UC-ABS-005` |
| `REQ-ABS-IF-004` | SWE.1 | Accept VDC / ADS pressure requests only with valid E2E + SecOC and heartbeat <= 100 ms *(illustrative)*; on timeout cancel external request without cancelling driver braking | `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-ABS-007` heartbeat loss | `UC-ABS-002` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ABS-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so magnetic or electrical fields cannot cause unintended solenoid actuation or loss of wheel-speed sensing | UN R13-H Annex 6 §4.3 (sourced); `REQ-CH-ENV-001` | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-ABS-008` EMC chamber with live valves | `UC-ABS-004` |
| `REQ-ABS-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without corrupting NvM calibration or entering unsafe valve state | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-ABS-009` supply transient bench | `UC-ABS-004` |
| `REQ-ABS-ENV-003` | SYS.2 / HWE | Feed ABS critical rail from `PWR-LV-CRITICAL` independent of comfort shedding; a single eFuse trip shall never remove both ABS modulation and the passive hydraulic service brake path | `REQ-CH-ENV-003` | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-ABS-004` power fault injection | `UC-ABS-003`, `UC-ABS-004` |
| `REQ-ABS-ENV-004` | HWE / SWE.1 | Thermally derate pump duty above 105 C board temperature *(illustrative)* while prioritising driver braking over ADS comfort; pump shutdown shall never disable passive hydraulic braking | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-ABS-011` thermal soak | `UC-ABS-003` |

---
