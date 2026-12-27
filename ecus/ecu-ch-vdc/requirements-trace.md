# ECU-CH-VDC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-vdc.md).

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows follow the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-FUN-001` | SYS.1 / SWE.1 | Compute desired yaw rate from steering angle, speed and estimated adhesion, and measure yaw rate directly with estimated side-slip derivative | UN R13-H §2.25.2–2.25.3; FMVSS 126 S5.1.1 | ASIL-D / P0 | `REQ-CH-FUN-002`, `UC-CH-002` | `ATP-VDC-001` Sine with Dwell; `UTP-VDC-FUSE-001` | `UC-VDC-001` |
| `REQ-VDC-FUN-002` | SWE.1 / SWE.3 | Coordinate braking, rear steering, camber and propulsion-torque limits within a single dynamic-stability envelope without conflicting simultaneous commands | UN R13-H §2.25.5; D2 §6 `ECU-CH-VDC` | ASIL-D / P0 | `REQ-CH-FUN-002`, `REQ-CH-IF-003` | `ITP-VDC-ARB-001` multi-actuator bench | `UC-VDC-002`, `UC-VDC-005` |
| `REQ-VDC-FUN-003` | SYS.1 / SWE.1 | Publish `CH_VDC_YawTarget`, `CH_VDC_TorqueLimit`, `CH_VDC_RWS_Limit`, `CH_VDC_CAMB_Limit` and `CH_VDC_ARB_State` with explicit units and timeout supervision | D2 §6 signal contract | ASIL-D / P0 | `REQ-CH-IF-003`, `ECU-CH-VDC` | `ITP-VDC-002` signal matrix audit | `UC-VDC-003`, `UC-VDC-004` |
| `REQ-VDC-FUN-004` | SWE.1 | Gate `ECU-CH-CA` AEB/MRM stability requests on ODD validity, periodic heartbeat and SOTIF confidence; cancel ADAS authority on ODD/confidence loss without cancelling driver braking | ISO 21448:2022; `REQ-CH-SAF-004` | ASIL-D / P0 | `REQ-CH-FUN-004`, `REQ-CH-VAR-002` | `STP-VDC-004` SOTIF trigger injection | `UC-VDC-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-PERF-001` | SYS.2 / SWE.2 | Run fusion and arbitration at 5 ms with bounded jitter and no task overrun *(illustrative)*; WCET <= 2 ms *(illustrative)* | 10–20 ms illustrative FTTI allocation; web-evidence G11 per-goal derivation required | ASIL-D / P0 | `REQ-CH-PERF-003` | `ITP-VDC-003` OS timing trace | `UC-VDC-001`, `UC-VDC-005` |
| `REQ-VDC-PERF-002` | SYS.1 / SWE.3 | Detect and react to sensor or E2E faults inside 10–20 ms FTTI *(illustrative)* before an unsafe set-point persists | `SG-CH-VDC-001` FTTI budget *(assumption)* | ASIL-D / P0 | `REQ-CH-SAF-001` | `STP-VDC-003` HIL fault injection | `UC-VDC-006` |
| `REQ-VDC-PERF-003` | SYS.1 | Respect the RWS+ESP combined safety-action budget of 113 ms class for 20 deg/s rear-steer actuator plus 100 ms ESP response in the RWS authority limiter | [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), accessed 2026-12-26; D2 §3 envelope | ASIL-D / P0 | `REQ-CH-PERF-003`, `ECU-CH-RWS` | `ATP-VDC-003` combined actuator HIL | `UC-VDC-003` |
| `REQ-VDC-PERF-004` | SYS.1 | Meet FMVSS 126 Sine with Dwell yaw-rate ratios <= 35 percent at 1.0 s and <= 20 percent at 1.75 s after completion of steer when ESC authority is granted | [eCFR 49 CFR 571.126 S5.2](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-FUN-002` | `ATP-VDC-001` vehicle track | `UC-VDC-001` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-SAF-001` | SYS.1 | `SG-CH-VDC-001`: prevent unintended yaw/roll destabilisation through wrong authority arbitration; `SG-CH-VDC-002`: prevent loss of driver brake/steer authority; safe state = fail-silent set-points and return of authority to driver path | HARA of unintended yaw torque and authority capture *(assumption)* | ASIL-D / P0 | `REQ-CH-SAF-001`, `HAZ-CH-VDC-001` | `ATP-VDC-002`, `STP-VDC-003` | `UC-VDC-006` |
| `REQ-VDC-SAF-002` | SYS.2 / HWE | Achieve ASIL-D hardware targets PMHF under 10 FIT, SPFM >= 99 percent, LFM >= 90 percent through lockstep core, MPU, dual-rail supply, independent watchdog and bus-off containment | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-002`, `REQ-CH-PERF-005` | `STP-VDC-005` FMEDA and fault injection | `UC-VDC-006` |
| `REQ-VDC-SAF-003` | SWE.1 / SWE.3 | Arbitrate through a single fixed-priority owner table with dual-inverted authority-enable words and independent monitor-core cross-check of every published limit | Freedom from interference; [ISO 26262-9:2018 Clause 5.4.9 and Table 1](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-001`, `MOD-CH-001` | `UTP-VDC-ARB-001`, `ITP-VDC-003` | `UC-VDC-005`, `UC-VDC-006` |
| `REQ-VDC-SAF-004` | SYS.2 | Prevent QM/ASIL-B zonal tasks or Ethernet traffic from delaying VDC closed-loop tasks; evidence of FFI required before any mixed-ASIL co-hosting | [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26; D2 G8 | ASIL-D / P0 | `REQ-CH-SAF-005`, `G1` | `STP-VDC-006` bus-load and FFI test | `UC-VDC-004`, `UC-VDC-006` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images, rollback protection and signed variant coding before any authority arbitration is enabled | UN R155 / [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-VDC-007` unsigned-image test | `UC-VDC-006` |
| `REQ-VDC-SEC-002` | SYS.2 / SWE.2 | Protect ADAS stability/MRM PDUs with SecOC MAC and freshness value; protect chassis sensor/actuator PDUs with AUTOSAR E2E P04/P05; protect non-closed-loop Ethernet with MACsec | `REQ-CH-SEC-002`; spoofing/replay TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-VDC-004` replay/MAC mismatch | `UC-VDC-004` |
| `REQ-VDC-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` limit/calibration writes and `0x31` arbitration self-tests unless UDS `0x27` SecurityAccess or `0x29` Authentication passes and vehicle is stationary *(assumption)*; keep `0x27` seed-and-key and `0x29` certificate authentication distinct | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); `REQ-CH-SEC-004` | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-VDC-005` negative-response test | `UC-VDC-006` |
| `REQ-VDC-SEC-004` | SYS.2 | Block OTA activation while `COORD_ACTIVE`, `ARB_LIMITED` or `MRM_ESCALATION` is set; report RXSWIN and calibration-signature DIDs to `ECU-SY-VHM` / `ECU-SY-UCM` | UN R156 01 series (in force 2026-06-04) | ASIL-D / SEC-P1 | `REQ-CH-SEC-003`, `REQ-CH-DIA-005` | `ATP-VDC-004` OTA inhibition test | `UC-VDC-006` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-VDC-005` UDS conformance | `UC-VDC-006` |
| `REQ-VDC-DIA-002` | SWE.1 | Store DTC plus freeze frame for IMU/yaw implausibility, steering-angle divergence, RWS/camber envelope violation, arbitration deadlock, E2E/SecOC loss and lost communication; drive yellow stability warning | UN R13-H Annex 6 §4.1 optical warning; `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-VDC-003` fault injection | `UC-VDC-006` |
| `REQ-VDC-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for yaw-rate offset learn, steering-angle zero learn and arbitration priority-table integrity check only under authenticated workshop safing conditions | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-VDC-006` routine test | `UC-VDC-006` |
| `REQ-VDC-DIA-004` | SYS.2 | Report RXSWIN, part-number, calibration-signature and ODD-confidence DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified chassis software | `REQ-CH-DIA-005`, UN R156 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-VDC-004` RXSWIN check | `UC-VDC-004`, `UC-VDC-006` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, enable regen-to-friction envelope coordination with `ECU-PT-VCU` and `ECU-CH-EBCM` while keeping the ABS wheel-slip ceiling authoritative | `REQ-CH-VAR-001` | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-VDC-005` BEV blend validation | `UC-VDC-002` |
| `REQ-VDC-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable direct ASIL-D ADAS stability channel with ISO 21448:2022 SOTIF confidence gating and periodic E2E frames | `REQ-CH-VAR-002`, D2 G8 | ASIL-D / P0 | `REQ-CH-VAR-002`, `REQ-CH-SAF-004` | `STP-VDC-004` SOTIF trigger injection | `UC-VDC-004` |
| `REQ-VDC-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure commercial-vehicle yaw/roll-over stability thresholds and UN R13 Annex 21 parameters via signed variant coding | `REQ-CH-VAR-003`; [UN R13 Rev.9](https://unece.org/sites/default/files/2024-03/R013r9e.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-VDC-006` heavy-vehicle test | `UC-VDC-001`, `UC-VDC-003` |
| `REQ-VDC-VAR-004` | SWE.2 / SWE.3 | Keep one signed variant-coding source of truth so co-packaging with `ECU-CH-EBCM` never drops VDC safety goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004`; D2 G1 | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-VDC-007` variant-matrix audit | `UC-VDC-006` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-IF-001` | SYS.2 / SWE.2 | Protect IMU and ADAS PDUs with E2E Profile 4 (16-bit length, 16-bit counter, 32-bit CRC poly 0xF4ACFB13, 32-bit explicit Data ID, 12-byte header) and wheel/steering/status PDUs with Profile 5 (8-bit counter, 16-bit CRC poly 0x1021, implicit 16-bit Data ID, 3-byte overhead), little-endian byte order | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; D2 G9 | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-VDC-004` CRC/counter injection | `UC-VDC-001`, `UC-VDC-004` |
| `REQ-VDC-IF-002` | SWE.2 / SWE.3 | Budget 64-byte CAN FD chassis frames per D2 G9: P04 leaves up to 52 bytes for user data before SecOC freshness/MAC and PDU overhead; P05 leaves up to 61 bytes; 8-byte Classic CAN frames shall not carry P04 | D2 G9; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; arithmetic *(illustrative frame size)* | ASIL-D / P0 | `REQ-CH-IF-001`, D2 G9 | `ITP-VDC-008` bus-load and payload audit | `UC-VDC-001`, `UC-VDC-005` |
| `REQ-VDC-IF-003` | SWE.1 | Publish `CH_VDC_YawTarget` (deg/s), `CH_VDC_TorqueLimit` (Nm), `CH_VDC_RWS_Limit` (deg), `CH_VDC_CAMB_Limit` (deg) and `CH_VDC_ARB_State` (enum) with explicit units, integer scaling, MaxDeltaCounter and timeout supervision | D2 §6 `ECU-CH-VDC` signal list | ASIL-D / P0 | `REQ-CH-IF-003`, D2 §6 | `ITP-VDC-002` signal matrix check | `UC-VDC-002`, `UC-VDC-003` |
| `REQ-VDC-IF-004` | SWE.1 | Accept `CA_AEB_DecelReq` (m/s²), `CA_MRM_SteerReq` (deg) and ODD/confidence DID only with valid E2E + SecOC and heartbeat <= 100 ms *(illustrative)*; on timeout cancel ADAS authority only | `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-VDC-004` heartbeat loss | `UC-VDC-004` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-VDC-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so radiated/conducted disturbance cannot corrupt IMU SPI/E2E PDUs or cause spurious yaw-limit publication | UN R13-H Annex 6 §4.3 UN R10 reference | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-VDC-008` EMC chamber | `UC-VDC-006` |
| `REQ-VDC-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, 6 V cold-crank dip *(illustrative)* and jump-start without losing NvM calibration or entering an unsafe authority state | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-VDC-009` supply transient bench | `UC-VDC-006` |
| `REQ-VDC-ENV-003` | SYS.2 / HWE | Feed VDC critical rail from `PWR-LV-CRITICAL` separated from comfort ZCU shedding; verify common-cause eFuse analysis across VDC, ESC/EBCM and EPS supplies (D2 G13) | `REQ-CH-ENV-003`, D2 G13 | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-VDC-005` supply FMEA | `UC-VDC-006` |
| `REQ-VDC-ENV-004` | HWE / SWE.1 | Thermally derate non-safety ADAS trim authority above 105 C board temperature *(illustrative)* while prioritising driver braking and yaw stability; derating shall never disable passive hydraulic braking | `REQ-CH-ENV-004` | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-VDC-007` thermal soak | `UC-VDC-001`, `UC-VDC-006` |

---
