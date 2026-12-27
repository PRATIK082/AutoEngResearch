# ECU-CH-ARS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ars.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ars.md).

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-FUN-001` | SYS.1 / SWE.1 | Execute 5 ms rear anti-roll torque commands strictly within the `ECU-CH-VDC` stability envelope | `UC-CH-009`; [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf) | ASIL-B / P0 *(illustrative pending HARA)* | `REQ-CH-FUN-007`, `UC-CH-009` | `ATP-ARS-001` roll track; `STP-ARS-001` HIL | `UC-ARS-001`, `UC-ARS-002` |
| `REQ-ARS-FUN-002` | SWE.1 / SWE.3 | Estimate body roll angle and roll rate from roll-rate sensor, lateral acceleration and corner ride height with plausibility supervision | `REQ-CH-FUN-007` | ASIL-B / P1 *(illustrative)* | `REQ-CH-FUN-007` | `UTP-ARS-ROLL-001`, `ITP-ARS-001` | `UC-ARS-001` |
| `REQ-ARS-FUN-003` | SWE.1 / SWE.3 | Convert clipped torque request into dual split-bar actuator angle/current targets with bounded torque slew and end-stop protection | Public active-roll torque up to 1,200/1,400 Nm and +/-30° / 4,500 Nm/s *(web-evidence §1.4)* | ASIL-B / P0 *(illustrative)* | `REQ-CH-FUN-007`, `REQ-CH-IF-005` | `ATP-ARS-002` actuator dyno; `UTP-ARS-TORQ-001` | `UC-ARS-001`, `UC-ARS-003` |
| `REQ-ARS-FUN-004` | SYS.2 / SWE.1 | Command passive-safe zero anti-roll torque on loss of VDC authority command, FFI violation, 48 V undervoltage or actuator fault while retaining the passive stabiliser bar | [UN R79 Annex 4](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-FUN-007`, `REQ-CH-SAF-005` | `STP-ARS-003` fault injection; `ATP-ARS-003` ASE track | `UC-ARS-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-PERF-001` | SYS.2 / SWE.2 | Run roll estimation and torque control on a **5 ms cycle** sourced from production active chassis control signalling, with bounded jitter and few ms sensor-to-motor latency | [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf); [web-evidence §1.4](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P0 *(illustrative ASIL)* | `REQ-CH-PERF-003` | `ITP-ARS-002` timing trace | `UC-ARS-001`, `UC-ARS-004` |
| `REQ-ARS-PERF-002` | SYS.1 / SYS.2 | Derive anti-roll FTTI from roll-to-yaw coupling and actuator torque slew *(hazard-derived, not blanket 50 ms)*; bound FDTI/FRTI with HIL and vehicle test | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-SAF-001` | `STP-ARS-003` fault-injection timing | `UC-ARS-004` |
| `REQ-ARS-PERF-003` | SYS.1 | Satisfy UN R79 Annex 4 ASE failure condition at 100 m radius / 80 km/h for M1/N1: no sudden significant change in vehicle behaviour and required warnings | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng); [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P0 *(illustrative pending HARA)* | `REQ-CH-FUN-007` | `ATP-ARS-003` ASE track test | `UC-ARS-004` |
| `REQ-ARS-PERF-004` | SYS.2 | Support production-class torque authority up to 1,200–1,400 Nm and brief 48 V motor power around 2.0 kW *(public data, variant dependent)* without exceeding VDC envelope | [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf); [web-evidence §1.4 and §3](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P1 *(illustrative)* | `REQ-CH-FUN-007` | `ATP-ARS-002` dyno power/torque sweep | `UC-ARS-001` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-SAF-001` | SYS.1 / HAZ | `HAZ-ARS-001` unintended anti-roll torque causes yaw perturbation / loss of control; `HAZ-ARS-002` loss of roll authority produces excessive body roll; **HARA elevation above ASIL-B is open (G6)** | [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-FUN-007`, `REQ-CH-SAF-001` | `ATP-ARS-SYS1-001`, `STP-ARS-003` | `UC-ARS-004` |
| `REQ-ARS-SAF-002` | SYS.2 / HWE | Demonstrate MPU-backed coexistence with QM `ZCU-RR` tasks (`TPMS`, `CAMB`) and 12 V/48 V supply FFA/FFI; otherwise inherit highest ASIL on the ZCU | [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-SAF-005`, `G4` | `STP-ARS-004` MPU/WCET/FFI proof | `UC-ARS-004` |
| `REQ-ARS-SAF-003` | SWE.1 / SWE.3 | Dual-inverted inverter-enable storage, VDC envelope range check, actuator angle/current plausibility and E2E verdict gate before any 48 V phase duty | Defensive SSR pattern | ASIL-B / P0 *(illustrative)* | `REQ-CH-FUN-007`, `SWE-CH-001` | `UTP-ARS-ACT-001`, `ITP-ARS-003` | `UC-ARS-004` |
| `REQ-ARS-SAF-004` | SYS.2 | Safe state = zero commanded anti-roll torque, passive stabiliser bar mechanically retained, yellow chassis warning; never apply full torque on loss of VDC heartbeat | [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P0 *(illustrative)* | `REQ-CH-FUN-007`, `REQ-CH-SAF-005` | `STP-ARS-003` heartbeat loss | `UC-ARS-004` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-SEC-001` | SYS.2 / HWE | HSM-rooted secure boot with signed A/B rollback-protected images on `ZCU-RR` ASIL-B partition before enabling 48 V inverter | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-B / SEC-P0 | `REQ-CH-SEC-001` | `STP-ARS-006` tampered image test | `UC-ARS-004` |
| `REQ-ARS-SEC-002` | SWE.2 | Protect VDC torque envelope and ADS roll requests with AUTOSAR E2E P04/P05 and SecOC MAC + freshness at gateway; authenticate Ethernet chassis status with MACsec | [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26 | ASIL-B / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-SEC-003` | `ITP-ARS-005` replay/forgery injection | `UC-ARS-005` |
| `REQ-ARS-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` torque-map calibration and `0x31` actuator sweep unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is at standstill *(assumption)* | `REQ-CH-SEC-004`; ISO 14229-1:2026 `0x27` vs `0x29` | ASIL-B / SEC-P1 | `REQ-CH-SEC-004` | `ITP-ARS-006` negative-response test | `UC-ARS-004` |
| `REQ-ARS-SEC-004` | SYS.2 | Block OTA activation while `ARS_ACTIVE` or `MRM` is active; log security events to `ECU-SY-EDR` / IDS | [UN R156 01 series](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-B / SEC-P1 | `REQ-CH-SEC-003` | `ATP-ARS-004` OTA inhibition | `UC-ARS-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 | `REQ-CH-DIA-001`; ISO 14229-1:2026 `0x27` + `0x29` | ASIL-B / P1 | `REQ-CH-DIA-001` | `ITP-ARS-006` UDS conformance | `UC-ARS-004` |
| `REQ-ARS-DIA-002` | SWE.1 | Latch DTC + freeze frame for roll-rate sensor drift, vane/motor pressure or current fault, actuator angle out of range, torque beyond VDC envelope, 48 V undervoltage, E2E/SecOC loss and heartbeat timeout; drive yellow chassis warning | `REQ-CH-DIA-002`; D2 `C1C00` / `U0121` *(illustrative)* | ASIL-B / P0 *(illustrative)* | `REQ-CH-DIA-002` | `STP-ARS-003` fault injection | `UC-ARS-004` |
| `REQ-ARS-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for actuator neutral learn, roll-rate offset learn and torque-sweep check only under authenticated standstill safing | `REQ-CH-DIA-003` | ASIL-B / P1 | `REQ-CH-DIA-003` | `ITP-ARS-007` routine abort on motion | `UC-ARS-004` |
| `REQ-ARS-DIA-004` | SYS.2 | Report RXSWIN, part-number and torque-envelope calibration-signature DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified chassis software | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | ASIL-B / P1 | `REQ-CH-DIA-005` | `ATP-ARS-004` RXSWIN check | `UC-ARS-004` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, configure reduced-torque 12 V hydraulic/vane ARS variant *(assumption)* with `ECU-CH-VDC` torque-vectored yaw coordination | `REQ-CH-VAR-001` | ASIL-B / P1 *(illustrative)* | `REQ-CH-VAR-001` | `ATP-ARS-005` BEV roll/yaw coordination | `UC-ARS-001` |
| `REQ-ARS-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable full 48 V electromechanical rear roll authority with SOTIF ODD supervision of ADS/MRM roll requests | `REQ-CH-VAR-002`, [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26 | ASIL-B / P0 *(illustrative)* | `REQ-CH-VAR-002` | `STP-ARS-007` SOTIF trigger injection | `UC-ARS-005` |
| `REQ-ARS-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure passive rear anti-roll bar only via signed variant coding *(assumption)* | `REQ-CH-VAR-003` | QM / P2 *(assumption)* | `REQ-CH-VAR-003` | `ATP-ARS-006` variant regression | `UC-ARS-004` |
| `REQ-ARS-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so integration with `ASUS`/`SCM`/`CDC` in a chassis controller never drops `ECU-CH-ARS` safety goals, DTCs or `Implements` traces | `REQ-CH-VAR-004`, [web-evidence G1](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P0 | `REQ-CH-VAR-004` | `ITP-ARS-008` variant-matrix audit | `UC-ARS-004` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-IF-001` | SYS.2 / SWE.2 | Protect ARS CAN FD PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID) or Profile 4 (CRC-32P4, 16-bit counter, length, 32-bit Data ID), little-endian byte order and explicit MaxDeltaCounter | [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 | ASIL-B / P0 | `REQ-CH-IF-001`, `REQ-CH-IF-005` | `ITP-ARS-005` CRC/counter injection | `UC-ARS-001`, `UC-ARS-005` |
| `REQ-ARS-IF-002` | SWE.1 | Accept `CH_VDC_ARS_TorqueLim` (Nm) and `CH_ARS_TorqueReq` (Nm) at 5 ms only with valid E2E (+ SecOC for ADS paths) and heartbeat <= 20 ms *(illustrative)*; on timeout command zero torque while keeping passive bar | `REQ-CH-IF-005`; [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf) | ASIL-B / P0 | `REQ-CH-IF-005` | `STP-ARS-003` heartbeat loss | `UC-ARS-004` |
| `REQ-ARS-IF-003` | SWE.2 | Publish `CH_ARS_RollRate` (deg/s), `CH_ARS_TorqueCmd` (Nm), `CH_ARS_TorqueAct` (Nm), `CH_ARS_PressAct` (bar) and `CH_ARS_Health` (bitfield) with explicit units, integer scaling and timeout supervision | D2 §6 `ECU-CH-ARS` signal list | ASIL-B / P0 | `REQ-CH-IF-005`, D2 §6 | `ITP-ARS-002` signal matrix check | `UC-ARS-001`, `UC-ARS-004` |
| `REQ-ARS-IF-004` | HWE / SWE.1 | Separate 12 V Terminal 30 logic and 48 V Terminal 40 power supervision; a 48 V undervoltage or DC/DC fault shall command zero torque without resetting the 12 V communication and warning path | [NHTSA TSB](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf); [web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md) | ASIL-B / P0 | `REQ-CH-ENV-002`, `REQ-CH-ENV-003` | `STP-ARS-008` supply fault injection | `UC-ARS-004` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ARS-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot cause unintended 48 V anti-roll torque or loss of roll-rate sensing | `REQ-CH-ENV-001`; [UN R10 family](https://unece.org/transport/vehicle-regulations) | ASIL-B / P0 | `REQ-CH-ENV-001` | `STP-ARS-009` EMC chamber | `UC-ARS-004` |
| `REQ-ARS-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start on 12 V logic without unintended actuator motion or calibration loss | `REQ-CH-ENV-002` | ASIL-B / P0 | `REQ-CH-ENV-002` | `STP-ARS-010` supply transient bench | `UC-ARS-004` |
| `REQ-ARS-ENV-003` | SYS.2 / HWE | Perform 12 V / 48 V supply FMEA and common-cause eFuse analysis across `PWR-LV-CRITICAL`, `ZCU-RR` and 48 V DC/DC so one trip cannot affect both ARS passive-safe state and safety-island braking/steering | [web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 | ASIL-B / P0 | `REQ-CH-ENV-003`, `HWE-CH-003` | `STP-ARS-004` supply FMEA + injection | `UC-ARS-004` |
| `REQ-ARS-ENV-004` | HWE / SWE.1 | Thermally derate 48 V inverter above 105 C board temperature *(illustrative)* while prioritising braking and steering over roll comfort; derate shall drive torque toward zero, never beyond VDC envelope | `REQ-CH-ENV-004` | ASIL-B / P0 | `REQ-CH-ENV-004` | `ATP-ARS-007` thermal soak | `UC-ARS-001`, `UC-ARS-004` |

---
