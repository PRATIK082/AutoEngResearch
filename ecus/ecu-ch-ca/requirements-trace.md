# ECU-CH-CA Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ca.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ca.md).

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CA-FUN-001` | SYS.1 / SWE.1 | Predict collision risk from fused object tracks and ego motion and compute a bounded `CA_AEB_DecelReq` (m/s²) when ODD is valid | `REQ-CH-FUN-004`; UN R152 AEB | ASIL-D + SOTIF / P0 | `REQ-CH-FUN-004`, `UC-CH-005` | `ATP-CA-001` AEB track; `STP-CA-001` scenario HIL | `UC-CA-001` |
| `REQ-CA-FUN-002` | SWE.1 / SWE.3 | Compute bounded `CA_MRM_SteerReq` (deg) for ADS fallback only when lateral clearance and stability envelope are confirmed by the independent safety evaluator | `REQ-CH-VAR-002`; `REQ-CH-FUN-004` | ASIL-D + SOTIF / P0 | `REQ-CH-VAR-002` | `STP-CA-002` MRM scenario HIL | `UC-CA-002` |
| `REQ-CA-FUN-003` | SYS.1 / SWE.2 | Route every AEB/MRM request exclusively through `ECU-CH-VDC` plausibility and authority gate; never command calipers or steering actuators directly | `REQ-CH-FUN-004` | ASIL-D / P0 | `REQ-CH-FUN-004` | `ITP-CA-004` authority-boundary audit | `UC-CA-001`, `UC-CA-004` |
| `REQ-CA-FUN-004` | SWE.1 / SWE.3 | Cancel AEB/MRM on ODD exit, perception confidence loss, VDC rejection or heartbeat timeout without removing driver braking | [ISO 21448:2022](https://www.iso.org/standard/77490.html); `REQ-CH-SAF-004` | ASIL-D + SOTIF / P0 | `REQ-CH-SAF-004` | `ATP-CA-002` false-positive scenario suite | `UC-CA-003`, `UC-CA-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CA-PERF-001` | SYS.1 | Run prediction and MRM cycle at 50 ms *(illustrative)* with end-to-end perception-to-brake FTTI 100–150 ms *(illustrative, HARA pending)* | D2 §6 `ECU-CH-CA` 50 ms *(illustrative)*; D2 `G11` | ASIL-D + SOTIF / P0 | `REQ-CH-PERF-003` | `STP-CA-003` timing and CPU-load HIL | `UC-CA-001`, `UC-CA-002` |
| `REQ-CA-PERF-002` | SYS.2 / SWE.2 | Cancel any external AEB/MRM request if heartbeat interval exceeds **100 ms** *(illustrative)* or E2E MaxDeltaCounter exceeds bound | `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-004` | `ITP-CA-005` timeout and counter injection | `UC-CA-003`, `UC-CA-004` |
| `REQ-CA-PERF-003` | SYS.1 | Demonstrate SOTIF scenario coverage for false-positive obstacles in curves, split-mu, occlusion and sensor degradation with documented residual risk | [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26 | ASIL-D + SOTIF / P0 | `REQ-CH-SAF-004` | `ATP-CA-002`, `ATP-CA-003` scenario campaign | `UC-CA-003` |
| `REQ-CA-PERF-004` | SWE.2 / SWE.3 | Bound worst-case response time of the safety evaluator and periodic CAN FD publication under full HPC Ethernet and DDS load *(illustrative target pending WCET proof)* | ISO 26262-9 Clause 6 FFI; D2 `G8` | ASIL-D / P0 | `REQ-CH-SAF-005` | `STP-CA-004` interference and bus-load injection | `UC-CA-001`, `UC-CA-002` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CA-SAF-001` | SYS.1 | `SG-CH-02` / `SG-CH-06`: prevent unintended deceleration or yaw torque and avoid/mitigate collision within ODD; safe state = cancel AEB/MRM, preserve driver braking and steering | HARA pending; `REQ-CH-SAF-004` | ASIL-D + SOTIF / P0 | `REQ-CH-SAF-004`, `HAZ-CH-001` | `ATP-CA-001`, `ATP-CA-002` | `UC-CA-001`, `UC-CA-003` |
| `REQ-CA-SAF-002` | SYS.2 / HWE | Independent ASIL-D safety evaluator on `SAFETY-ISLAND` with lockstep, HSM, independent power/clock and WCET isolation from HPC QM/D planning; decomposition `C(D)+A(D)`, `B(D)+B(D)` or `D(D)+QM(D)` only with proven independence and DFA | [ISO 26262-9:2018 Table 1 / Clause 7](https://www.iso.org/standard/68391.html); ISO 26262-6:2018 7.4.8; D2 `G8` | ASIL-D / P0 | `REQ-CH-SAF-005`, `G8` | `STP-CA-005` FFI, FMEDA and DFA review | `UC-CA-001`, `UC-CA-003` |
| `REQ-CA-SAF-003` | SWE.1 / SWE.3 | Dual-inverted request-enable storage plus independent evaluator check of TTC, decel bound, lateral clearance and VDC authority acknowledgement before periodic publication | `REQ-CH-SAF-003`, `MOD-CH-001` | ASIL-D / P0 | `REQ-CH-SAF-003` | `UTP-CA-REQ-001`, `ITP-CA-003` | `UC-CA-001`, `UC-CA-002` |
| `REQ-CA-SAF-004` | SYS.2 | Do not rely on event-triggered DDS alone for the safety channel; use periodic E2E-protected frames plus consumer timeout and MaxDeltaCounter supervision | AUTOSAR E2E detection-only periodic-data assumption; D2 `G8` | ASIL-D / P0 | `REQ-CH-IF-001`, `REQ-CH-IF-004` | `ITP-CA-005` DDS loss and CAN FD E2E test | `UC-CA-001`, `UC-CA-004` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CA-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images and rollback protection on HPC safety island and ADAS SoC before enabling request publication | UN R155 / ISO/SAE 21434 against forged perception or calibration | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-CA-006` signed/unsigned image test | `UC-CA-005` |
| `REQ-CA-SEC-002` | SYS.2 / SWE.2 | Protect `CA_AEB_DecelReq` and `CA_MRM_SteerReq` with AUTOSAR E2E P04 + SecOC MAC and freshness value; authenticate Ethernet safety-status traffic with MACsec; reject replay and forged commands | `REQ-CH-SEC-002`; spoofing/replay TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-004` | `ITP-CA-005` replay, MAC mismatch and freshness resync | `UC-CA-001`, `UC-CA-005` |
| `REQ-CA-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` ODD/threshold calibration writes and `0x31` evaluator routines unless UDS `0x27`/`0x29` authentication passes at standstill with AEB/MRM inactive *(assumption)* | `REQ-CH-SEC-004`; workshop safing | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-CA-006` negative-response test | `UC-CA-005` |
| `REQ-CA-SEC-004` | SYS.2 | Block OTA activation while `AEB_ACTIVE`, `MRM` or `CA_SOTIF_RESTRICTED` is set; log integrity and low-confidence events to `ECU-SY-EDR` / IDS | `REQ-CH-SEC-003`; UN R156 safe-state gate | ASIL-D / SEC-P1 | `REQ-CH-SEC-003` | `ATP-CA-004` OTA inhibition test | `UC-CA-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CA-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 gateway, including confidence and ODD DIDs | `REQ-CH-DIA-001`; D2 §6 confidence DID | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-CA-006` UDS conformance | `UC-CA-005` |
| `REQ-CA-DIA-002` | SWE.1 | Latch DTC plus freeze frame and report to `ECU-SY-VHM` for false-positive obstacle, perception degradation, stale prediction, evaluator disagreement, SecOC failure and lost VDC execution acknowledgement | `REQ-CH-DIA-002` (D2 family `U0293`) | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-CA-007` fault and SOTIF trigger injection | `UC-CA-003`, `UC-CA-005` |
| `REQ-CA-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for safety-evaluator self-test and E2E/SecOC freshness resynchronisation only under authenticated standstill safing *(DTC hex codes illustrative)* | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-CA-007` routine abort test | `UC-CA-005` |
| `REQ-CA-DIA-004` | SYS.2 | Report RXSWIN, part number and signed ODD/perception calibration-signature DIDs for `ECU-SY-VHM` / `ECU-SY-UCM` campaign gating | `REQ-CH-DIA-005`, UN R156 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-CA-004` RXSWIN check | `UC-CA-005` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CA-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, bound `CA_AEB_DecelReq` against regen-to-friction blend availability through `ECU-CH-VDC` and `ECU-PT-VCU` | `REQ-CH-VAR-001` | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-CA-005` BEV AEB blend test | `UC-CA-001` |
| `REQ-CA-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable full MRM and SOTIF ODD supervision with `ECU-AD-CA` independent safety channel | `REQ-CH-VAR-002`, ISO 21448:2022 | ASIL-D / P0 | `REQ-CH-VAR-002` | `STP-CA-008` ADS fallback scenario suite | `UC-CA-002`, `UC-CA-003` |
| `REQ-CA-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure heavy-vehicle stopping and directional/roll-over stability envelopes through `ECU-CH-VDC` signed variant coding *(assumption)* | `REQ-CH-VAR-003` | ASIL-D / P1 | `REQ-CH-VAR-003` | `ATP-CA-006` heavy derivative scenario test | `UC-CA-004` |
| `REQ-CA-VAR-004` | SWE.2 / SWE.3 | Keep one signed ODD/variant-coding source of truth so HPC and safety-island partitions never drop safety goals, SOTIF limits or `Implements` traces | `REQ-CH-VAR-004`, D2 `G8` | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-CA-008` variant-matrix audit | `UC-CA-005` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CA-IF-001` | SYS.2 / SWE.2 | Protect `CA_AEB_DecelReq` and `CA_MRM_SteerReq` periodic CAN FD PDUs with AUTOSAR E2E Profile 4 (CRC-32P4 0x1F4ACFB13, 16-bit counter, 16-bit length, 32-bit explicit Data ID, 12-byte header) plus SecOC MAC and freshness; guard DDS/SOME/IP planning services with MACsec and `ara::iam` | [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26; `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-001`, `REQ-CH-IF-004` | `ITP-CA-005` CRC/counter/MAC/replay injection | `UC-CA-001`, `UC-CA-002` |
| `REQ-CA-IF-002` | SWE.1 | Publish `CA_AEB_DecelReq` (m/s²), `CA_MRM_SteerReq` (deg), `CA_ODD_Status` (enum), `CA_Confidence` (ratio) and `CA_SOTIF_Trigger` (bitfield) with explicit units, little-endian scaling and timeout supervision | D2 §6 `ECU-CH-CA` signal list | ASIL-D / P0 | `REQ-CH-IF-004` | `ITP-CA-002` signal matrix audit | `UC-CA-001`, `UC-CA-003` |
| `REQ-CA-IF-003` | SWE.2 | Consume gPTP-synchronised perception object tracks and ego-motion services from `HPC-ADAS` via `ara::com` with timestamp plausibility and staleness rejection; cross-check against `ECU-AD-CA` independent channel where equipped | `REQ-CH-IF-001`; master catalogue `ECU-AD-CA` | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-CA-001` timestamp and stale-track injection | `UC-CA-001`, `UC-CA-003` |
| `REQ-CA-IF-004` | SWE.1 | Accept `VDC_AuthAck` and actuator execution status only with valid E2E P04 + SecOC; on rejection or execution deviation cancel AEB/MRM and report `U0293` | `REQ-CH-IF-004`, `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-CA-007` VDC rejection injection | `UC-CA-004` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CA-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions on HPC safety island and CAN FD channels so disturbance cannot cause forged or stuck AEB/MRM requests | `REQ-CH-ENV-001`; UN R10 | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-CA-009` EMC chamber with live request monitoring | `UC-CA-003` |
| `REQ-CA-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump and cold-crank dip *(illustrative)* without corrupting signed ODD calibration or leaving an AEB request latched | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-CA-010` supply transient bench | `UC-CA-003` |
| `REQ-CA-ENV-003` | SYS.2 / HWE | Feed HPC safety island from `PWR-LV-CRITICAL` independent of ADAS comfort/SoC shedding; one eFuse trip shall never remove both prediction and safety evaluation without safe cancellation | `REQ-CH-ENV-003`, D2 `G13` | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-CA-005` power fault injection | `UC-CA-002`, `UC-CA-003` |
| `REQ-CA-ENV-004` | HWE / SWE.1 | On ADAS SoC thermal derate, reduce ODD and cancel MRM rather than issuing unvalidated trajectory requests; braking and steering safety island remains available | `REQ-CH-ENV-004` | ASIL-D / P1 | `REQ-CH-ENV-004` | `ATP-CA-007` thermal soak and ODD restriction | `UC-CA-002`, `UC-CA-003` |

---
