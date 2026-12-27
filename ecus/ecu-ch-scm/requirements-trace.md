# ECU-CH-SCM Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-scm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-scm.md).

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows follow the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-FUN-001` | SYS.1 / SWE.1 | Regenerate tank pressure between calibrated hysteresis bounds while monitoring compressor current, temperature and dryer purge | D2 §6 `ECU-CH-SCM`; `REQ-CH-FUN-003` | ASIL-B *(illustrative)* / P1 | `REQ-CH-FUN-003` | `ATP-SCM-001` pressure rig | `UC-SCM-002` |
| `REQ-SCM-FUN-002` | SYS.1 / SWE.1 | Measure four corner heights, detect implausible single-corner deviation and perform load-adaptive self-levelling with roll balance preserved | D2 §6 signal contract | ASIL-B *(illustrative)* / P1 | `REQ-CH-FUN-003`, `ECU-CH-ASUS` | `STP-SCM-001` height rig fault injection | `UC-SCM-003` |
| `REQ-SCM-FUN-003` | SWE.1 / SWE.3 | Drive fill and dump solenoids under mutual-exclusion lockout with current feedback and timed end-position confirmation | Valve-block leak / unintended height-change hazard | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-002` | `UTP-SCM-VALVE-001`, `ITP-SCM-001` | `UC-SCM-001`, `UC-SCM-005` |
| `REQ-SCM-FUN-004` | SWE.1 | Accept advisory aero/ride-height mode from `ECU-CH-VDC` / `HPC-CENTRAL` only when dynamic stability and speed envelope are valid | D2 G3 boundary; `REQ-CH-VAR-002` | ASIL-B *(illustrative)* / P2 | `REQ-CH-VAR-002` | `ITP-SCM-002` mode arbitration | `UC-SCM-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-PERF-001` | SYS.2 / SWE.2 | Run height/valve control at 50 ms and compressor supervision at 100 ms with bounded jitter *(illustrative)* | D2 §6 `ECU-CH-SCM` 50 ms *(illustrative)* | ASIL-B *(illustrative)* / P1 | `REQ-CH-PERF-003` | `ITP-SCM-003` OS timing trace | `UC-SCM-001`, `UC-SCM-002` |
| `REQ-SCM-PERF-002` | SYS.1 / SWE.3 | Detect and react to valve current fault or height-sensor implausibility within 100 ms *(illustrative)* before unsafe height change persists | `SG-CH-SCM-001` FTTI budget *(assumption)* | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-001` | `STP-SCM-002` HIL fault injection | `UC-SCM-005` |
| `REQ-SCM-PERF-003` | SYS.1 | Keep air-suspension height and roll change within the UN R79 auxiliary-steering stability envelope under single-actuator failure, with OEM HARA confirmation | [EUR-Lex 2025/3 UN R79 Annex 4](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26; D2 G6 | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-004`, `REQ-CH-ENV-001` | `ATP-SCM-002` vehicle stability test | `UC-SCM-003`, `UC-SCM-004` |
| `REQ-SCM-PERF-004` | SWE.3 | Bound valve maximum on-time per cycle and enforce a cool-down duty limit to prevent solenoid thermal runaway *(illustrative calibration)* | Compressor/valve thermal hazard | ASIL-B *(illustrative)* / P1 | `REQ-CH-ENV-004` | `UTP-SCM-VALVE-002` duty-cycle test | `UC-SCM-002` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-SAF-001` | SYS.1 | `SG-CH-SCM-001`: prevent unintended ride-height change, tank overpressure or roll instability; FTTI 100 ms *(illustrative)*; safe state = hold tank pressure and current height with valves inhibited and yellow warning | D2 §6; *(OEM HARA pending)* | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-001`, `HAZ-CH-SCM-001` | `ATP-SCM-002`, `STP-SCM-002` | `UC-SCM-005` |
| `REQ-SCM-SAF-002` | SYS.2 / HWE | Achieve ASIL-B hardware targets (SPFM >= 90 percent, LFM >= 60 percent *(illustrative from public ISO 26262-5 tables)*) through supply monitoring, valve current feedback, pressure relief and independent watchdog | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [TI FIT/FMEDA summary](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), accessed 2026-12-26 | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-002` | `STP-SCM-004` FMEDA and fault injection | `UC-SCM-005` |
| `REQ-SCM-SAF-003` | SWE.1 / SWE.3 | Mutual-exclusion valve lockout with dual-inverted valve-enable words, LIN/CAN height plausibility check and pressure-range guard before compressor or valve energisation | Freedom from interference; [ISO 26262-9:2018 Clause 5.4.9](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-001`, `MOD-CH-001` | `UTP-SCM-VALVE-001`, `ITP-SCM-001` | `UC-SCM-001`, `UC-SCM-005` |
| `REQ-SCM-SAF-004` | SYS.2 | Prevent shared 12 V eFuse or 48 V DC/DC faults from simultaneously disabling braking/steering supplies and SCM safe hold; produce FFI and supply FMEA evidence | [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26; D2 G13 | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-005`, `REQ-CH-ENV-003` | `STP-SCM-005` common-cause supply FMEA | `UC-SCM-005` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images, rollback protection and signed height/load calibration before valve actuation is enabled | UN R155 / [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-B / SEC-P0 | `REQ-CH-SEC-001` | `STP-SCM-006` unsigned-image test | `UC-SCM-005` |
| `REQ-SCM-SEC-002` | SYS.2 / SWE.2 | Protect chassis height/mode PDUs with AUTOSAR E2E Profile 5 and SecOC on advisory SOME/IP mode channel; reject unauthenticated ride-height commands | `REQ-CH-SEC-002`, spoofing TARA | ASIL-B / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-SCM-004` replay/MAC test | `UC-SCM-004` |
| `REQ-SCM-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` height/load calibration writes and `0x31` valve self-tests unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is stationary *(assumption)* | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); `REQ-CH-SEC-004` | ASIL-B / SEC-P1 | `REQ-CH-SEC-004` | `ITP-SCM-005` negative-response test | `UC-SCM-005` |
| `REQ-SCM-SEC-004` | SYS.2 | Block OTA activation while `LEVELLING` or `COMPRESSOR_RUN` is set; report RXSWIN and calibration signature DIDs to `ECU-SY-VHM` / `ECU-SY-UCM` | UN R156 01 series (in force 2026-06-04) | ASIL-B / SEC-P1 | `REQ-CH-SEC-003`, `REQ-CH-DIA-005` | `ATP-SCM-003` OTA inhibition test | `UC-SCM-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and via DoIP gateway | `REQ-CH-DIA-001` | ASIL-B / P1 | `REQ-CH-DIA-001` | `ITP-SCM-005` UDS conformance | `UC-SCM-005` |
| `REQ-SCM-DIA-002` | SWE.1 | Store DTC plus freeze frame for height-sensor open/short or implausibility, tank-pressure out of range, compressor over-temperature/stall, valve current fault, LIN timeout and E2E loss; drive yellow suspension warning | D2 §6 failure modes; `REQ-CH-DIA-002` | ASIL-B / P0 | `REQ-CH-DIA-002` | `STP-SCM-002` fault injection | `UC-SCM-005` |
| `REQ-SCM-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for height-sensor zero learn, valve block leak test and compressor prime only under authenticated stationary workshop conditions | `REQ-CH-DIA-003` | ASIL-B / P1 | `REQ-CH-DIA-003` | `ITP-SCM-006` routine test | `UC-SCM-005` |
| `REQ-SCM-DIA-004` | SYS.2 | Report RXSWIN, part-number, calibration-signature and compressor-cycle DID so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified suspension software | `REQ-CH-DIA-005`, UN R156 | ASIL-B / P1 | `REQ-CH-DIA-005` | `ATP-SCM-003` RXSWIN check | `UC-SCM-005` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, enable speed-gated aero-lowering mode with `ECU-CH-VDC` stability envelope and battery-range advisory only | `REQ-CH-VAR-001` | ASIL-B *(illustrative)* / P2 | `REQ-CH-VAR-001` | `ATP-SCM-004` aero-mode validation | `UC-SCM-004` |
| `REQ-SCM-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, share the suspension controller package with `ECU-CH-ASUS` and `ECU-CH-CDC` using MPU isolation and WdgM supervision evidence | D2 G1 packaging note; [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26 | ASIL-B *(illustrative)* / P1 | `REQ-CH-VAR-002` | `STP-SCM-007` FFI partitioning test | `UC-SCM-001` |
| `REQ-SCM-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure commercial load-adaptive height bounds, tank volume and dryer-service interval via signed variant coding | `REQ-CH-VAR-003` | ASIL-B *(illustrative)* / P1 | `REQ-CH-VAR-003` | `ATP-SCM-005` loaded vehicle test | `UC-SCM-003` |
| `REQ-SCM-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so `ASUS` + `SCM` + `CDC` sharing never drops SCM DTC ownership or `Implements` traces | `REQ-CH-VAR-004` | ASIL-B *(illustrative)* / P0 | `REQ-CH-VAR-004` | `ITP-SCM-007` variant-matrix audit | `UC-SCM-005` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-IF-001` | SYS.2 / SWE.2 | Protect chassis ride-height/mode PDUs with AUTOSAR E2E Profile 5 (8-bit counter, 16-bit CRC poly 0x1021, implicit 16-bit Data ID, 3-byte overhead), little-endian byte order; use Profile 4 only on high-integrity Ethernet/ADAS supervision PDUs where payload allows | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; D2 G9 | ASIL-B / P0 | `REQ-CH-IF-001` | `ITP-SCM-004` CRC/counter fault injection | `UC-SCM-001`, `UC-SCM-004` |
| `REQ-SCM-IF-002` | SWE.2 / SWE.3 | Budget 64-byte CAN FD frames: P05 uses 3 bytes, leaving up to 61 bytes before SecOC overhead; P04 uses 12 bytes, leaving up to 52 bytes; never configure P04 on 8-byte Classic CAN or LIN frames *(illustrative frame size)* | D2 G9; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-B / P0 | `REQ-CH-IF-001`, D2 G9 | `ITP-SCM-008` bus-load and payload audit | `UC-SCM-001` |
| `REQ-SCM-IF-003` | SWE.1 | Publish `CH_SCM_TankPress` (kPa), `CH_SCM_Level_1..4` (mm), `CH_SCM_ValveCmd` (enum), `CH_SCM_CompressorState` (enum) and `CH_SCM_HeightTarget` (mm) with explicit units, scaling and timeout supervision | D2 §6 `ECU-CH-SCM` signal list | ASIL-B / P0 | `REQ-CH-IF-003`, D2 §6 | `ITP-SCM-002` signal matrix check | `UC-SCM-001`, `UC-SCM-003` |
| `REQ-SCM-IF-004` | SWE.1 | Accept LIN 2.2A height frames with ID, parity/CRC and timeout supervision; reject advisory mode requests without E2E/SecOC and valid VDC stability state | `REQ-CH-IF-004`, LIN 2.2A | ASIL-B / P0 | `REQ-CH-IF-004` | `STP-SCM-002` LIN dropout injection | `UC-SCM-003`, `UC-SCM-004` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCM-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot cause unintended compressor or valve energisation | UN R13-H Annex 6 §4.3 UN R10 reference | ASIL-B / P0 | `REQ-CH-ENV-001` | `STP-SCM-008` EMC chamber | `UC-SCM-005` |
| `REQ-SCM-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, 6 V cold-crank dip *(illustrative)* and 48 V load-dump transient without unsafe valve state or NvM corruption | `REQ-CH-ENV-002`, D2 G13 | ASIL-B / P0 | `REQ-CH-ENV-002` | `STP-SCM-009` 12 V/48 V supply transient bench | `UC-SCM-005` |
| `REQ-SCM-ENV-003` | SYS.2 / HWE | Separate 12 V Terminal 30 logic from 48 V Terminal 40 actuator power eFuse; one eFuse trip shall never remove both SCM safe-hold logic and `PWR-LV-CRITICAL` braking/steering supply | `REQ-CH-ENV-003`, D2 G13 | ASIL-B / P0 | `REQ-CH-ENV-003` | `STP-SCM-005` common-cause FMEA | `UC-SCM-005` |
| `REQ-SCM-ENV-004` | HWE / SWE.1 | Thermally derate compressor duty above calibrated cylinder-head temperature and trip on over-temperature *(illustrative thresholds)*; include mechanical tank pressure relief independent of software | `REQ-CH-ENV-004`, active chassis power class `[R25]` | ASIL-B / P0 | `REQ-CH-ENV-004` | `ATP-SCM-006` thermal and overpressure rig | `UC-SCM-002`, `UC-SCM-005` |

---
