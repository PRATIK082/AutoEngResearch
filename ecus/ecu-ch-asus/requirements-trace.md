# ECU-CH-ASUS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-asus.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-asus.md).

## 3. Mandatory Requirement Types (8 Types, 29 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-FUN-001` | SYS.1 / SWE.1 | Estimate four-corner ride height from LIN height sensors and air-spring pressures, and perform static load levelling within calibrated deadband | `REQ-CH-FUN-006`, `REQ-CH-FUN-007` | ASIL-B *(illustrative)* / P1 | `REQ-CH-FUN-006`, `UC-CH-009` | `ATP-ASUS-001` load-levelling rig; `STP-ASUS-001` HIL | `UC-ASUS-001` |
| `REQ-ASUS-FUN-002` | SWE.1 / SWE.3 | Execute speed-dependent height and aero-lowering demands only within the `ECU-CH-VDC` stability and ground-clearance envelope | `REQ-CH-FUN-006`; `[R25]` active-chassis coordination | ASIL-B *(illustrative)* / P1 | `REQ-CH-FUN-006` | `ITP-ASUS-BRD-001` envelope clipping test | `UC-ASUS-002`, `UC-ASUS-003` |
| `REQ-ASUS-FUN-003` | SWE.3 | Drive air-spring inlet/exhaust valves and compressor with current feedback and thermal duty supervision; on any fault hold current ride height and inhibit valves | `REQ-CH-FUN-006`, D2 §6 passive-safe state | ASIL-B *(illustrative)* / P0 | `REQ-CH-FUN-006` | `ITP-ASUS-VALVE-001` valve bench; `STP-ASUS-002` | `UC-ASUS-004` |
| `REQ-ASUS-FUN-004` | SWE.1 | Coordinate cross-axle levelling with `ECU-CH-ARS` / `ECU-CH-SCM` / `ECU-CH-CDC` through the central chassis platform without creating a destabilising heave or roll moment | D2 `G1` production architecture `[R25]` | ASIL-B *(illustrative)* / P1 | `REQ-CH-FUN-006` | `STP-ASUS-003` multi-actuator HIL | `UC-ASUS-003` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-PERF-001` | SYS.2 / SWE.2 | Ingest chassis-platform coordination commands every **5 ms** *(sourced active-chassis bulletin `[R25]`)* and run ride-height control at 50 ms *(illustrative)* | `[R25]`; D2 §6 `ECU-CH-ASUS` 50 ms *(illustrative)* | ASIL-B *(illustrative)* / P1 | `REQ-CH-PERF-003` | `ITP-ASUS-002` bus-cycle and timing trace | `UC-ASUS-002` |
| `REQ-ASUS-PERF-002` | SYS.1 / SWE.1 | Enter passive-safe hold within 50 ms *(illustrative)* of VDC or chassis-coordinator heartbeat loss, LIN sensor implausibility or supply fault | Pending HARA-derived FTTI; D2 `G6` / `G11` | ASIL-B *(illustrative)* / P0 | `REQ-CH-FUN-006`, `REQ-CH-SAF-005` | `STP-ASUS-004` heartbeat and sensor fault injection | `UC-ASUS-004` |
| `REQ-ASUS-PERF-003` | SWE.3 | Bound compressor duty cycle and derate above calibrated cylinder-head temperature *(illustrative)* while preserving valve-based passive-safe closure | Thermal protection and D2 `G13` | ASIL-B *(illustrative)* / P2 | `REQ-CH-ENV-004` | `ATP-ASUS-002` thermal soak | `UC-ASUS-001`, `UC-ASUS-004` |
| `REQ-ASUS-PERF-004` | SYS.2 | Achieve worst-case response-time bound for the MPU-isolated suspension partition under full QM zonal bus and interrupt load *(illustrative target pending WCET proof)* | ISO 26262-9 Clause 6 FFI; D2 `G4` | ASIL-B *(illustrative)* / P1 | `REQ-CH-SAF-005` | `STP-ASUS-005` interference and bus-load test | `UC-ASUS-004` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-SAF-001` | SYS.1 | `SG-CH-05` prevent unintended chassis actuation causing loss of directional stability; safe state = hold current ride height, close valves, stop compressor, passive mechanical spring/damper retained | HARA pending (`G6`); `REQ-CH-FUN-006` | ASIL-B *(illustrative)* / P0 | `REQ-CH-FUN-006`, `HAZ-CH-001` | `ATP-ASUS-003`, `STP-ASUS-004` | `UC-ASUS-003`, `UC-ASUS-004` |
| `REQ-ASUS-SAF-002` | SYS.2 / SWE.2 | Prove freedom from interference from QM zonal tasks via MPU configuration, WCET, DMA and bus-access budgets; otherwise the suspension partition inherits the highest ASIL on the host | [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html); ISO 26262-6:2018 7.4.9; D2 `G4` | ASIL-B *(illustrative)* / P0 | `REQ-CH-SAF-005` | `STP-ASUS-005` partitioning audit and fault injection | `UC-ASUS-004` |
| `REQ-ASUS-SAF-003` | SWE.1 / SWE.3 | Gate every valve and compressor drive on dual-inverted enable words, E2E verdict, height plausibility and current feedback; default outputs to valve-closed on reset | `REQ-CH-FUN-006`, `MOD-CH-001` | ASIL-B *(illustrative)* / P0 | `REQ-CH-FUN-006` | `UTP-ASUS-VALVE-001`, `ITP-ASUS-003` | `UC-ASUS-001`, `UC-ASUS-004` |
| `REQ-ASUS-SAF-004` | SYS.2 | Ensure one eFuse trip never removes both the ZCU logic feed and the passive-safe valve-closure path, including 12 V / 48 V DC/DC common-cause analysis | D2 `G13`; `[R25]` 12 V Terminal 30 / 48 V Terminal 40 split | ASIL-B *(illustrative)* / P1 | `REQ-CH-ENV-003` | `STP-ASUS-006` supply FMEA and fault injection | `UC-ASUS-004` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images and rollback protection on the ZCU hosting the suspension partition | UN R155 / ISO/SAE 21434 | ASIL-B / SEC-P0 | `REQ-CH-SEC-001` | `STP-ASUS-007` signed/unsigned image test | `UC-ASUS-005` |
| `REQ-ASUS-SEC-002` | SYS.2 / SWE.2 | Protect VDC envelope and chassis-coordinator PDUs with AUTOSAR E2E P05 and SecOC MAC + freshness at the gateway boundary; reject forged height commands | `REQ-CH-SEC-002`; spoofing TARA | ASIL-B / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-ASUS-005` replay and MAC mismatch | `UC-ASUS-003`, `UC-ASUS-005` |
| `REQ-ASUS-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` height-offset writes and `0x31` valve/compressor routines unless UDS `0x27`/`0x29` authentication passes at standstill with engine off *(assumption)* | `REQ-CH-SEC-004`; workshop safing | ASIL-B / SEC-P1 | `REQ-CH-SEC-004` | `ITP-ASUS-006` negative-response test | `UC-ASUS-005` |
| `REQ-ASUS-SEC-004` | SYS.2 | Block OTA activation while levelling is active and log integrity violations to `ECU-SY-EDR` / IDS | `REQ-CH-SEC-003`; UN R156 safe-state gate | ASIL-B / SEC-P1 | `REQ-CH-SEC-003` | `ATP-ASUS-004` OTA inhibition test | `UC-ASUS-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001` | ASIL-B / P1 | `REQ-CH-DIA-001` | `ITP-ASUS-006` UDS conformance | `UC-ASUS-005` |
| `REQ-ASUS-DIA-002` | SWE.1 | Latch DTC plus freeze frame and drive suspension telltale for air-spring valve open/short, height-sensor implausibility, compressor stall/over-temperature, E2E/SecOC loss and lost VDC communication | `REQ-CH-DIA-002` (D2 baseline family `C1C00`) | ASIL-B *(illustrative)* / P1 | `REQ-CH-DIA-002` | `STP-ASUS-004` fault-injection matrix | `UC-ASUS-004` |
| `REQ-ASUS-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for valve self-test, compressor prime and height-offset learn only under authenticated standstill safing *(DTC hex codes illustrative)* | `REQ-CH-DIA-003` | ASIL-B / P1 | `REQ-CH-DIA-003` | `ITP-ASUS-007` routine abort test | `UC-ASUS-005` |
| `REQ-ASUS-DIA-004` | SYS.2 | Report RXSWIN, part number and signed calibration-signature DIDs for `ECU-SY-VHM` / `ECU-SY-UCM` campaign gating | `REQ-CH-DIA-005`, UN R156 | ASIL-B / P2 | `REQ-CH-DIA-005` | `ATP-ASUS-004` RXSWIN check | `UC-ASUS-005` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, enable load-dependent levelling and aero-height mode bounded by `ECU-CH-VDC` speed limit | `REQ-CH-VAR-001` | ASIL-B *(illustrative)* / P1 | `REQ-CH-VAR-001` | `ATP-ASUS-005` BEV load and aero test | `UC-ASUS-001`, `UC-ASUS-002` |
| `REQ-ASUS-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable central chassis platform coordination with `ECU-CH-ARS`/`SCM`/`CDC` and SOTIF ODD restriction of active height changes | `REQ-CH-VAR-002`, ISO 21448:2022 | ASIL-B *(illustrative)* / P1 | `REQ-CH-VAR-002` | `STP-ASUS-008` ODD and interference injection | `UC-ASUS-003` |
| `REQ-ASUS-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure rear load-sensing levelling and trailer-grade compensation via signed variant coding *(assumption)* | `REQ-CH-VAR-003` | ASIL-B *(illustrative)* / P1 | `REQ-CH-VAR-003` | `ATP-ASUS-006` loaded van rig test | `UC-ASUS-001` |
| `REQ-ASUS-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so ZCU-RL/RR hosting changes never drop safety goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004` | ASIL-B / P1 | `REQ-CH-VAR-004` | `ITP-ASUS-008` variant-matrix audit | `UC-ASUS-005` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-IF-001` | SYS.2 / SWE.2 | Protect VDC envelope and chassis-coordinator PDUs with AUTOSAR E2E Profile 5 (CRC-16 0x1021, 8-bit counter, implicit 16-bit Data ID) or Profile 4 where ASIL-D uplink is required, little-endian encoding | [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; `REQ-CH-IF-001` | ASIL-B / P1 | `REQ-CH-IF-001` | `ITP-ASUS-005` CRC/counter/timeout injection | `UC-ASUS-002`, `UC-ASUS-004` |
| `REQ-ASUS-IF-002` | SWE.1 | Acquire four corner height sensors over LIN with explicit mm scaling, timeout supervision and stale-frame rejection | `REQ-CH-IF-005`; D2 §6 `CH_ASUS_Height_1..4` | ASIL-B *(illustrative)* / P1 | `REQ-CH-IF-005` | `ITP-ASUS-001` LIN fault injection | `UC-ASUS-001`, `UC-ASUS-004` |
| `REQ-ASUS-IF-003` | SWE.2 | Publish `CH_ASUS_Height_1..4` (mm), `CH_ASUS_ValveCmd` (duty %), `CH_ASUS_Compressor` (bool), `CH_ASUS_Active` (bool) and `CH_ASUS_SafeState` (enum) with explicit units and timeout supervision | D2 §6 `ECU-CH-ASUS` signal list | ASIL-B *(illustrative)* / P1 | `REQ-CH-IF-005` | `ITP-ASUS-002` signal matrix check | `UC-ASUS-001` |
| `REQ-ASUS-IF-004` | SWE.1 | Accept `CH_VDC_Envelope` and central chassis-platform coordination commands only with valid E2E + SecOC and 5 ms / 50 ms heartbeat bounds *(sourced 5 ms platform cycle `[R25]`)* | `REQ-CH-IF-004`, `[R25]` | ASIL-B / P0 | `REQ-CH-IF-004` | `STP-ASUS-004` heartbeat loss | `UC-ASUS-003`, `UC-ASUS-004` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-ASUS-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot cause unintended air-spring valve or compressor actuation | `REQ-CH-ENV-001`; UN R10 | ASIL-B / P0 | `REQ-CH-ENV-001` | `STP-ASUS-009` EMC chamber with live valves | `UC-ASUS-004` |
| `REQ-ASUS-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without corrupting height calibration or leaving valves open | `REQ-CH-ENV-002` | ASIL-B / P1 | `REQ-CH-ENV-002` | `STP-ASUS-010` supply transient bench | `UC-ASUS-004` |
| `REQ-ASUS-ENV-003` | SYS.2 / HWE | Separate 12 V Terminal 30 logic from 48 V Terminal 40 active-chassis power where equipped, and protect the compressor feed with an independent eFuse; one eFuse trip shall not defeat passive-safe valve closure | `REQ-CH-ENV-003`, D2 `G13`; `[R25]` | ASIL-B *(illustrative)* / P1 | `REQ-CH-ENV-003` | `STP-ASUS-006` supply FMEA | `UC-ASUS-004` |
| `REQ-ASUS-ENV-004` | HWE / SWE.1 | Thermally derate compressor duty above calibrated head temperature *(illustrative)* while prioritising braking and steering loads over suspension comfort | `REQ-CH-ENV-004` | ASIL-B / P2 | `REQ-CH-ENV-004` | `ATP-ASUS-002` thermal soak | `UC-ASUS-001` |

---
