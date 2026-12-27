# ECU-SY-EDR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-edr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-edr.md).

# ECU-SY-EDR — Vehicle Data Recorder / Event Data Recorder Deep Per-ECU Dossier

**Canonical ID:** `ECU-SY-EDR` (Vehicle Data Recorder / Event Data Recorder)  
**Domain:** D8 — Safety, Cybersecurity, OTA, Diagnostics & Health  
**Layer:** `DOM` / `SYS.1` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Status:** Active derivation, **Status**: Approved (aligned to [D8 domain specification](../domains/08-safety-cyber-ota-diagnostics.md))  
**Baseline:** [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (entry `ECU-SY-EDR`, `DERIVED`, `SAFETY-ISLAND`, `ASIL-D / SEC`), [web-evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md), [coverage manifest](./COVERAGE_MANIFEST.md), [protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md).  
**Toolchain reference (local-only; plain-code reference, no link):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2 (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`).

---

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working Concept

`ECU-SY-EDR` is the tamper-evident **pre-crash circular buffer and crash-event recorder** hosted on the independent `SAFETY-ISLAND`. It continuously captures pre-crash dynamic time-series data (indicated vehicle speed, accelerator pedal/throttle, service brake, and *if recorded* engine rpm, ABS activity, stability control and steering input), latches a write-once crash record on trigger, enforces a time-zero alignment and sequence/multi-event counter, and exposes an authenticated **read-only** retrieval path for post-crash forensic and regulatory readout.

Regulatory timing baseline (primary sources retrieved 2026-12-26): **49 CFR 563.5** defines *Event* (crash or physical occurrence meeting the trigger threshold, or any non-reversible deployable restraint deployment, whichever occurs first), *EDR* and *Capture* (volatile circular buffering at regular intervals); **49 CFR 563.7 Table I** requires longitudinal delta-V from `0` to `250 ms` or `0` to End of Event Time plus `30 ms`, whichever is shorter, at `100 samples/s`, maximum longitudinal delta-V and time of maximum over `0-300 ms` or End of Event Time plus `30 ms`, pre-crash speed/throttle/service brake over `-20 to 0 s` at `10 samples/s` (with a phase-in footnote retaining `-5.0 to 0 s` at `2 samples/s` for vehicles manufactured before 1 September 2031), ignition cycle at crash and at download, driver belt status and airbag warning lamp at `-1.0 s`, airbag deployment times, multi-event count, time from event 1 to 2 and a "complete file recorded" flag; **49 CFR 563.8 Table III** sets longitudinal delta-V range `-100 to +100 km/h` at `±10%` / `1 km/h` resolution, indicated speed `0-200 km/h` at `±1 km/h` / `1 km/h`, and time of maximum delta-V at `±3 ms` / `2.5 ms` resolution; **49 CFR 563.9(a)** requires locking the deployment-event memory against future overwriting (eCFR <https://www.ecfr.gov/current/title-49/section-563.5>, <https://www.ecfr.gov/current/title-49/section-563.7>, <https://www.ecfr.gov/current/title-49/section-563.8>, <https://www.ecfr.gov/current/title-49/section-563.9>; Federal Register 2026-05-18 final rule amending pre-crash duration/rate <https://www.federalregister.gov/documents/2026/05/18/2026-09849/event-data-recorders>, accessed 2026-12-26).

UN GRSG / UN R160 baseline: the GRSG EDR informal-group proposal (<https://unece.org/sites/default/files/2021-11/ECE-TRANS-WP.29-GRSG-2021-32e.pdf>, accessed 2026-12-26) defines trigger thresholds of change in longitudinal or lateral vehicle velocity **more than 8 km/h within 150 ms or less**, activation of a non-reversible occupant restraint system, and activation of a vulnerable-road-user secondary safety system (where fitted), with a non-volatile buffer capable of accommodating at least three events where the manufacturer so decides; UN R160 01 series (<https://unece.org/transport/documents/2023/01/standards/un-regulation-no160-revision-1-event-data-recorder-edr-01>), Amend. 2 to R160r1 Annex 4 Table 1 (`0-250 ms` or End of Event Time plus `30 ms`, lateral acceleration `500 Hz`, `-50 to +50 g`, `±10%`, `1 g` resolution; <https://unece.org/sites/default/files/2025-01/R160r1am2e.pdf>), the R160 Step 2 proposal (<https://unece.org/sites/default/files/2026-04/GRSG-131-06e.pdf>) and the 03-series proposal at GRSG's 132nd session (<https://unece.org/sites/default/files/2026-08/ECE-TRANS-WP.29-GRSG-2026-38e.pdf>, accessed 2026-12-26) are tracked as the international EDR alignment path. Exact market applicability per variant remains an *(assumption)* pending OEM regulatory mapping.

**Design invariant (freedom from interference, ISO 26262-9 Clause 7):** `ECU-SY-EDR` has **no actuator output path** and never writes safety-supervisor state. Its independent `SAFETY-ISLAND` supply, clock and non-volatile write-once store are shared only with `ECU-SY-SAFE` (a deliberate dependent-failure domain that must be documented in DFA), and are isolated from OTA, diagnostic and infotainment planes. Event latching is safety-relevant; retrieval is read-only and authentication-gated per UN R155 Annex 5 threat 21.1 (unauthorised deletion/manipulation of system event logs).

### 1.2 Placement Gate Walkthrough G1-G5

| Gate | Decision question | Verdict for `ECU-SY-EDR` | Rationale and gate consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, or fail-safe actuator loop? | **Yes — primary** | ASIL-D capture and trigger latching on `SAFETY-ISLAND`; direct connection to safety-island crash/accelerometer and restraint bus |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching? | **Not primary** | Consumes CAN FD signals via `ZCU-*`/`ECU-NW-CGW` gateway and direct safety-island sensor lines; no regional load drive |
| `G3` | Cross-zone fusion, cloud/PKI, OTA campaign? | **No** | No backend upload path; retrieval is local read-only diagnostic, not cloud telemetry |
| `G4` | Safety redundancy or OEM variant portability required? | **Yes — secondary (SHARED)** | Write-once tamper-evident storage and timebase shared with `ECU-SY-SAFE`; DFA over shared clock, supply and NVM mandatory |
| `G5` | Legacy certified supplier black box retained? | **No** | EDR algorithm is derived here; any certified restraint algorithm is connected via a secured read-only interface |

**Committed gate path:** `G1 + G4`, matching the D8 domain derivation row for `ECU-SY-EDR`.

### 1.3 Host, SoC Class, Stack and Envelope

| Attribute | Derivation |
|---|---|
| Canonical ID / input | `ECU-SY-EDR`, `DERIVED` ([master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)) |
| Host | `SAFETY-ISLAND`, independent ASIL-D safety MCU with tamper-evident flash/FRAM; paired with `ECU-SY-SAFE` under `G4` |
| SoC class | ASIL-D lockstep MCU + authenticated write-once NVM *(illustrative selection: AURIX TC4x class with CSRM security module from catalogue)* |
| OS / middleware | AUTOSAR CP (or safety-island native RTOS), `StbM` / gPTP timebase, `Dem` event reporting, E2E protection, HSM-backed MAC on stored records |
| Capture interfaces | CAN FD (E2E CRC/counter/DataID, SecOC Profile 1 `24Bit-CMAC-8Bit-FV` where configured), direct accelerometer / crash-pulse and restraint hardwired lines, StbM/gPTP time sync |
| Diagnostics | UDS ISO 14229-1:2026 `0x10`, `0x22` (read-only EDR DID), `0x19` DTC/freeze frame, `0x29` Authentication (APCE/ACR) preferred with hardened `0x27` SecurityAccess fallback for legacy workshop tools; `0x2E`/`0x2F` rejected with NRC `0x33`/`0x34`; DoIP ISO 13400-2:2025 routed via `ECU-SY-DCM` |
| Safety / security | ASIL-D *(assumption pending OEM HARA)*; SEC integrity and anti-tamper aligned to ISO/SAE 21434:2021, UN R155 [2025/5] Annex 5 threats 21.1/20.5, ITU-T X.1380 cloud EDR security guidance |
| Timing / storage | Pre-crash circular buffer `-20 to 0 s` at `10 Hz`, crash window `0-250 ms` at `100 Hz`, max delta-V window `0-300 ms`, master time accuracy `±3 ms` / `2.5 ms` resolution (49 CFR 563.7/563.8); non-volatile capacity *(assumption: >= 3 locked events, aligned to GRSG buffer guidance)*; trigger-to-freeze latency *(illustrative: <= 10 ms)*; time-zero alignment *(illustrative: within ±2.5 ms of StbM/gPTP)* |
| Power / environmental | Independent safety-island supply with hold-up *(illustrative: >= 500 ms post-crash power-loss ride-through)*; ISO 16750 / LV 124 load-dump and UN R10 EMC; operating ambient *(illustrative: -40 to +85 degC)*; sleep contribution *(assumption: < 1.0 W on safety island)* |

### 1.4 Variant Applicability

| Variant | `ECU-SY-EDR` scope | Regulatory / storage policy | Trace |
|---|---|---|---|
| `VAR-CEV-001` | Included, full 49 CFR 563 / UN R160 alignment where market applies | Write-once locked records, >=3 events *(assumption)*, read-only DID retrieval | D8 Section 8; 49 CFR 563.7; UN R160 |
| `VAR-PSUV-001` | Included, plus extended pre-crash health snapshot | Same core timing with additional `ECU-SY-VHM` health context *(assumption)* | D8 Section 8; UN R155 Annex 5 threat 21.1 |
| `VAR-CVAN-001` | Included with market-specific threshold calibration *(assumption)* | UN R169 heavy-duty EDR path evaluated separately where applicable | UNECE GRSG R169 Supplement 1 proposal |

### 1.5 Plane Separation and Working Context

```mermaid
flowchart LR
  SENS["Crash pulse and restraint hardwired lines"] --> CAP["ECU-SY-EDR SWC-EDR-CAP circular pre-crash buffer"]
  CANFD["CAN FD E2E and SecOC vehicle dynamics"] --> CAP
  STB["StbM and gPTP timebase"] --> CAP
  CAP --> TRIG["Trigger threshold and restraint event arbiter"]
  TRIG --> LATCH["SWC-EDR-LATCH write-once event freeze"]
  LATCH --> NVM["Tamper-evident flash or FRAM locked slots"]
  HSM["HSM MAC and monotonic event counter"] --> LATCH
  SAFE["ECU-SY-SAFE safety supervisor"] --> TRIG
  NVM --> RETR["SWC-EDR-RETR read-only authenticated retrieval"]
  DCM["ECU-SY-DCM UDS and DoIP gateway"] --> RETR
  RETR --> TOOL["Forensic tester read only"]
  LATCH --> DEM["ECU-SY-DEM DTC and freeze frame"]
  SAFE -- "Hard-wired safe-state gate only" --> ACT["Actuator safe state"]
  RETR -. "FFI barrier ISO 26262-9 Clause 7 no actuator path" .-> ACT
```

Diagram 1 traces `REQ-EDR-SAFE-001`, `REQ-EDR-SAFE-002`, `REQ-EDR-SEC-002` and the D8 plane-separation invariant.

---

## 2. Use Cases

| Use-case ID | Name | Actor / Trigger | Observable outcome | Trace to baseline |
|---|---|---|---|---|
| `UC-EDR-001` | Continuous pre-crash circular capture | Ignition-on, normal driving | Speed/throttle/brake at `-20 to 0 s` `10 Hz` plus *if recorded* channels buffered with StbM timestamps and E2E status | 49 CFR 563.7 Table I; `REQ-SY-EDR` capture |
| `UC-EDR-002` | Longitudinal/lateral crash delta-V trigger | `> 8 km/h` velocity change within `<= 150 ms` (GRSG), or restraint deployment (49 CFR 563.5) | Time-zero fixed, `0-250 ms` at `100 Hz` delta-V and `0-300 ms` max delta-V captured, buffer locked against overwrite | 49 CFR 563.5/563.7/563.9; GRSG 2021-32e sec 3.3.1 |
| `UC-EDR-003` | Multi-event and power-loss survivability | Second crash event, or power cut during NVM commit | Dual-inverted CRC commit preserves prior locked record; multi-event count and time from event 1 to 2 stored; `complete file recorded` flag accurate | 49 CFR 563.7 Table I; `REQ-SY-ENV-002` |
| `UC-EDR-004` | Authenticated read-only forensic retrieval | Authorised tester via `0x10` + `0x29` APCE (or hardened `0x27`) | Locked record plus MAC and event-counter chain of custody returned via `0x22` DID; any `0x2E`/`0x2F` write returns NRC `0x33`/`0x34` | UN R155 Annex 5 threat 21.1; ISO 14229-1:2026 |
| `UC-EDR-005` | Storage fault and evidence degradation reporting | NVM write verify/CRC fail or latch trigger loss | Evidence-degradation DTC and freeze frame reported to `ECU-SY-DEM`; `ECU-SY-VHM` health summary flags degraded recorder; no actuator effect | D8 `ECU-SY-EDR` failure modes; illustrative `SY_EDR_STORAGE_FAULT` |

### 2.1 EDR Trigger, Freeze and Retrieval Decision Flowchart

```mermaid
flowchart TD
  START["Pre-crash circular capture active"] --> E2E{"E2E and SecOC and StbM valid"}
  E2E -- "No" --> DEG["Flag degraded channel and latch diagnostic event"]
  E2E -- "Yes" --> TRIG{"Velocity change > 8 km/h in 150 ms or restraint deployed"}
  TRIG -- "No" --> START
  TRIG -- "Yes" --> TZ["Fix time zero and freeze pre-crash -20 to 0 s window"]
  TZ --> CAP["Capture delta-V 0 to 250 ms at 100 Hz and max 0 to 300 ms"]
  CAP --> MULTI{"Locked slot available and prior events < capacity"}
  MULTI -- "No" --> OVER["Overwrite only unlocked oldest slot and set complete file flag false"]
  MULTI -- "Yes" --> COMMIT["Dual-inverted CRC and HSM MAC commit into write-once slot"]
  COMMIT --> VER{"Read-back verify and monotonic counter pass"}
  VER -- "No" --> DEG
  VER -- "Yes" --> LOCK["Lock event memory against future overwriting"]
  LOCK --> RETR{"Authenticated read-only UDS 0x29 or 0x27 request"}
  RETR -- "No" --> DENY["Return NRC 0x33 or 0x34 and emit security event"]
  RETR -- "Yes" --> OUT["Return locked record plus MAC chain of custody"]
  DEG --> REPORT["Report SY_EDR_STORAGE_FAULT to Dem and VHM"]
```

Diagram 2 realises `UC-EDR-001` through `UC-EDR-005` and cites 49 CFR 563.7/563.9 and GRSG 2021-32e thresholds.

---

## 3. Mandatory Requirements (8 Types, 18 Rows)

All rows inherit the [D8 domain requirement catalogue](../domains/08-safety-cyber-ota-diagnostics.md) as single source of truth; ECU-local IDs refine rather than renumber canonical IDs. Unsourced numeric values are explicitly marked *(illustrative)* or *(assumption)*.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-FUN-001` | `ECU-SY-EDR` shall continuously capture indicated speed, throttle/pedal percentage and service brake status over `-20 to 0 s` at `10 Hz` *(49 CFR 563.7 Table I; pre-2031 phase-in `-5.0 to 0 s` at `2 Hz`)* and capture longitudinal delta-V over `0 to 250 ms` or End of Event Time plus `30 ms`, whichever is shorter, at `100 Hz`. | `SWE.1` / 49 CFR 563.7 | ASIL-D · P1 | `ATP-EDR-001`, replay of recorded CAN FD/fuel-gauge trace against golden sample table | `UC-EDR-001`, `UC-EDR-002` |
| `REQ-EDR-FUN-002` | The recorder shall compute maximum longitudinal delta-V and time of maximum over `0-300 ms` or End of Event Time plus `30 ms`, and record ignition cycle at crash and at download, driver belt status and frontal airbag warning lamp at `-1.0 s`, airbag deployment times, multi-event count, time from event 1 to 2 and "complete file recorded" flag. | `SWE.1` / 49 CFR 563.7, 563.8 | ASIL-D · P1 | `ATP-EDR-001`, synthetic crash-profile conformance bench | `UC-EDR-002`, `UC-EDR-003` |
| `REQ-EDR-FUN-003` | Event recording shall trigger when longitudinal or lateral velocity change exceeds `8 km/h` within `150 ms or less`, or on non-reversible occupant restraint activation, or on vulnerable-road-user secondary safety system activation where fitted, whichever occurs first *(GRSG ECE/TRANS/WP.29/GRSG/2021-32e sec 3.3.1; 49 CFR 563.5)*. | `SYS.2` / 49 CFR 563.5 | ASIL-D · P1 | `ATP-EDR-002`, threshold sweep and restraint pulse injection | `UC-EDR-002` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-PERF-001` | Reported data elements shall meet 49 CFR 563.8 Table III format: longitudinal delta-V `-100 to +100 km/h` at `±10%` and `1 km/h` resolution; indicated speed `0-200 km/h` at `±1 km/h` and `1 km/h`; time of maximum delta-V accuracy `±3 ms` and `2.5 ms` resolution. | `SWE.1` / 49 CFR 563.8 | ASIL-D · P1 | `ATP-EDR-001`, calibrated accelerometer and speed-simulator accuracy sweep | `UC-EDR-002` |
| `REQ-EDR-PERF-002` | Trigger-to-freeze and write-once commit shall complete within *(illustrative: 10 ms trigger detection, 500 ms post-crash NVM commit with independent supply hold-up)* and preserve pre-crash samples without gap across time zero. | `SYS.2` / `REQ-SY-PERF-002` | ASIL-D · P1 | `ATP-EDR-003`, power-cut-at-write HIL and timestamp continuity audit | `UC-EDR-003` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-SAFE-001` | On any valid trigger the recorder shall lock the deployment event memory against future overwriting (49 CFR 563.9(a)) and shall never allow a diagnostic or OTA actor to clear, overwrite or modify a locked record. | `SYS.1` / 49 CFR 563.9; `REQ-SY-SAFE-003` | ASIL-D · P1 | `ATP-EDR-004`, overwrite-attempt fault injection via UDS and OTA plane | `UC-EDR-003`, `UC-EDR-004` |
| `REQ-EDR-SAFE-002` | Freedom from interference: `ECU-SY-EDR` shall have no direct actuator output, shall share only the documented `SAFETY-ISLAND` supply/clock/NVM domain with `ECU-SY-SAFE`, and shall not depend on `HPC-CENTRAL` availability for capture or latching; dependent failure analysis shall cover shared power, clock, bus and NVM. | `DOM` / `SYS.2` / ISO 26262-9 Clause 7 | ASIL-D · P1 | `STP-EDR-003`, DFA report and island isolation bench | `UC-EDR-001`, `UC-EDR-005` |
| `REQ-EDR-SAFE-003` | Loss of StbM/gPTP timebase, E2E/CAN FD channel health or storage write verification shall not corrupt a locked record; the recorder shall mark affected channels or evidence as degraded, latch a timestamped diagnostic event and preserve a safe default timestamp policy *(assumption: monotonic local safety-island counter with free-run drift flag)*. | `SYS.2` / `REQ-SY-SAFE-004` | ASIL-D · P1 | `ITP-EDR-004`, clock fault and bus fault injection | `UC-EDR-001`, `UC-EDR-005` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / UN R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-SEC-001` | Locked records shall be protected by HSM-backed MAC and a monotonic, non-rollbackable event counter; deletion, manipulation or re-ordering attempts shall be detected and reported as timestamped security events (UN R155 Annex 5 threat 21.1, ITU-T X.1380), with no exposure of private key material. | `SYS.2` / `REQ-SY-SEC-001`, `REQ-SY-SEC-003` | SEC · P1 | `ATP-EDR-004`, NVM bit-flip and counter-regression fault injection | `UC-EDR-004`, `UC-EDR-005` |
| `REQ-EDR-SEC-002` | Retrieval shall be authenticated and read-only; debug/JTAG access to the evidence store shall be disabled in production and gated by `ECU-SY-PKI` identity and `ECU-SY-BOOT` secure-boot state (UN R155 Annex 5 threat 28.2). | `SYS.2` / `REQ-SY-SEC-003` | SEC · P1 | `ITP-EDR-005`, debugger and unauthenticated-read negative suite | `UC-EDR-004` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-DIAG-001` | Authenticated retrieval shall use UDS `0x10` extended session plus `0x29` Authentication (APCE/ACR) and `0x22` readDataByIdentifier for locked EDR evidence and chain-of-custody metadata; `0x27` SecurityAccess remains a hardened fallback for legacy workshop tooling *(ISO 14229-1:2026 retains both services)*. | `SWE.1` / `REQ-SY-DIAG-001`, `REQ-SY-DIAG-003` | ASIL-D / SEC · P1 | `ATP-EDR-005`, UDS conformance and negative-response suite | `UC-EDR-004` |
| `REQ-EDR-DIAG-002` | `0x2E`/`0x2F` writes, `0x11` ECUReset clearing locked memory and `0x14` clearDiagnosticInformation targeting locked evidence shall be rejected with NRC `0x33` (securityDenied) or `0x34` (authenticationRequired); `0x19` readDTCInformation shall expose storage-health and channel-degradation DTC `SY_EDR_STORAGE_FAULT` *(illustrative)* and receiver loss-of-communication `U0140-87` (FTB `0x87`). | `SWE.1` / `REQ-SY-DIAG-001` | ASIL-D / SEC · P1 | `ATP-EDR-005`, destructive-service rejection and DTC read | `UC-EDR-005` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-CFG-001` | Market-specific EDR applicability, trigger thresholds, pre-crash sampling duration, optional *if recorded* channel list and event-capacity shall be CRC-protected variant calibration with last-known-good fallback; `VAR-CVAN-001` heavy-duty EDR mapping is *(assumption)*. | `DOM` / `REQ-SY-CFG-001`, `REQ-SY-CFG-004` | ASIL-D · P1 | `ATP-EDR-006`, variant matrix and NVM CRC corruption test | `UC-EDR-001`, `UC-EDR-002` |
| `REQ-EDR-CFG-002` | Trigger and timing calibration values cited in this dossier are *(illustrative)* or *(assumption)* except primary-standard values from 49 CFR 563.7/563.8 and GRSG 2021-32e; OEM freeze and type-approval mapping remain open. | `DOM` / `REQ-SY-CFG-004` | QM · P2 | `ATP-EDR-006`, calibration provenance audit | `UC-EDR-001` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-IF-001` | Vehicle dynamics and restraint channels shall be consumed over CAN FD with E2E CRC/counter/DataID and, where configured, SecOC Profile 1 `24Bit-CMAC-8Bit-FV` freshness/MAC; missing, stale or MAC-failed PDUs shall be flagged as degraded without corrupting the locked record. | `SYS.2` / `REQ-SY-IF-001` | ASIL-D · P1 | `ITP-EDR-002`, bus fault and SecOC freshness replay injector | `UC-EDR-001`, `UC-EDR-005` |
| `REQ-EDR-IF-002` | Timebase shall be supplied by `StbM`/gPTP (IEEE 802.1AS) with sync-status propagation to `ECU-SY-SOC` and `ECU-SY-VHM`; DTC and evidence-degradation status shall be reported to `ECU-SY-DEM` and diagnostic readout routed via `ECU-SY-DCM` (DoIP ISO 13400-2:2025). | `SYS.2` / `REQ-SY-IF-002` | ASIL-D · P1 | `ITP-EDR-003`, time-sync and routed diagnostic conformance | `UC-EDR-004`, `UC-EDR-005` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-ENV-001` | The safety-island recorder shall meet UN R10 EMC and ISO 16750 / LV 124 load-dump, transient and temperature qualification; crash pulse survivability *(assumption: qualification to the OEM crash-pulse profile)* shall not erase locked evidence. | `HWE` / `REQ-SY-ENV-001` | ASIL-D · P1 | `ATP-EDR-007`, EMC, thermal and mechanical shock chamber | `UC-EDR-002`, `UC-EDR-003` |
| `REQ-EDR-ENV-002` | Independent supply hold-up *(illustrative: >= 500 ms)* and atomic dual-inverted CRC NVM commits shall preserve locked records and the monotonic counter through power loss during write; `ECU-SY-SAFE` remains authoritative on the same independent supply domain. | `HWE` / `REQ-SY-ENV-002`, `REQ-SY-ENV-004` | ASIL-D · P1 | `ITP-EDR-001`, board-level power-cut-at-write rig | `UC-EDR-003` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

### 4.1 Level Chain and Status Gates

| Level | Development artifact ID | Paired test artifact ID | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EDR-DOM-001` | `ATP-EDR-006` | Regulatory scope: 49 CFR 563.5/563.7/563.8/563.9, UN GRSG EDR/DSSAD and UN R160 series path, UN R155 [2025/5] Annex 5 threat 21.1, ISO 26262, ISO/SAE 21434 across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`. | ASIL-D / SEC | `REQ-SY-DOM-001`, `REQ-EDR-CFG-001` | **Status**: Approved |
| `SYS.1` | `SYS-EDR-001` | `STP-EDR-001` | Vehicle-level goal: deterministic pre-crash and crash data available after the event, locked against manipulation, with no actuator path and safe-stop preserved. | ASIL-D / SEC | `SYS-SY-001`, `UC-EDR-001`..`005` | **Status**: Approved |
| `HAZ` | `HAZ-EDR-001` | `STP-EDR-002` | Joint HARA/TARA: loss of crash evidence, corrupted time zero, unauthorised log deletion/manipulation, cascading failure via shared safety-island supply/clock/NVM; ASIL-D allocation and TARA treatment. | ASIL-D / SEC | `HAZ-SY-001`, `REQ-EDR-SAFE-001` | **Status**: Approved |
| `SYS.2` | `SYS-EDR-002` | `STP-EDR-003` | Allocation to `SAFETY-ISLAND` ASIL-D MCU, tamper-evident write-once flash/FRAM, HSM MAC and monotonic counter, CAN FD + StbM inputs, `ECU-SY-DCM` read-only retrieval; FTTI and FFI criteria. | ASIL-D / SEC | `SYS-SY-002`, `REQ-EDR-SAFE-002` | **Status**: Approved |
| `HWE` | `ARCH-EDR-HWE-001` | `ITP-EDR-001` | Lockstep MCU, independent supply and clock, write-once NVM with unlocked margin, HSM key isolation, crash-pulse and load-dump hardening, power-fail atomic commit hardware support. | ASIL-D / SEC | `ARCH-SY-HWE-001`, `REQ-EDR-ENV-002` | **Status**: Approved |
| `SWE.1` | `REQ-EDR-SWE-001` | `ITP-EDR-002` | Software and SSR: 49 CFR 563.7/563.8 data element timing/format, GRSG/563.5 trigger matrix, E2E/SecOC checks, time-zero arbitration, locked storage and read-only UDS access. | ASIL-D / SEC | `REQ-SY-SWE-001`, `REQ-EDR-FUN-001`..`003` | **Status**: Approved |
| `SWE.2` | `ARCH-EDR-SWC-001` | `ITP-EDR-003` | Four SWCs on AUTOSAR CP safety-island partition, explicit ports/runnables, StbM/Dem/DCM/HSM interfaces and separation from update and diagnostic write paths. **Implements**: `SYS-EDR-002`, `REQ-EDR-SWE-001` | ASIL-D / SEC | `ARCH-SY-SWC-001`, `REQ-EDR-IF-001`..`002` | **Status**: Approved |
| `SWE.3` | `MOD-EDR-001` | `UTP-EDR-001` | Module contracts: circular buffer index arithmetic, 100 Hz/10 Hz sample schedulers, trigger debounce, dual-inverted commit record, MAC/counter verification, read-only DID state gate. | ASIL-D / SEC | `MOD-SY-001`, `MOD-SY-002` | **Status**: Approved |
| `SWE.4` | `MOD-EDR-002` | `UTP-EDR-002` | Code-level constructs: static allocation, bounded loops, explicit initialisation, MISRA C:2025 / CERT C guards, atomic 32-bit CRC commit invariant, no dynamic memory, MC/DC evidence *(assumption: 100 percent MC/DC on ASIL-D trigger and commit gates)*. | ASIL-D / SEC | `MOD-SY-002`, `REQ-EDR-ENV-002` | **Status**: Approved |

### 4.2 Paired Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-EDR-001` | Acceptance | `REQ-EDR-FUN-001`, `REQ-EDR-FUN-002`, `REQ-EDR-PERF-001` | 49 CFR 563.7/563.8 timing and format conformance | All Table I elements within specified windows/rates; Table III range, accuracy and `2.5 ms` resolution met | Calibrated dynamics and accelerometer HIL | **Status**: Approved |
| `ATP-EDR-002` | Acceptance | `REQ-EDR-FUN-003` | GRSG and 49 CFR trigger matrix | `> 8 km/h` in `<= 150 ms` longitudinal/lateral, restraint deployment and VRU secondary system triggers all latch; sub-threshold events do not | Crash-pulse and restraint simulator | **Status**: Approved |
| `ATP-EDR-003` | Acceptance | `REQ-EDR-PERF-002`, `REQ-EDR-ENV-002` | Power-fail commit and multi-event survivability | Prior locked event intact after power cut during commit; multi-event count and complete-file flag accurate | Power-cut-at-write rig | **Status**: Approved |
| `ATP-EDR-004` | Acceptance | `REQ-EDR-SAFE-001`, `REQ-EDR-SEC-001` | Write-once lock and anti-tamper | Deployment memory locked against overwrite; NVM bit-flip and counter regression detected with security event | NVM fault injector + UDS overwrite attempt | **Status**: Approved |
| `ATP-EDR-005` | Acceptance | `REQ-EDR-DIAG-001`, `REQ-EDR-DIAG-002` | Authenticated read-only retrieval and DTC reporting | `0x29` APCE and `0x27` fallback succeed; `0x2E`/`0x2F`/`0x14` denial returns NRC `0x33`/`0x34`; `SY_EDR_STORAGE_FAULT` and `U0140-87` readable via `0x19` | DoIP/UDS conformance tester | **Status**: Approved |
| `ATP-EDR-006` | Acceptance | `REQ-EDR-DOM-001`, `REQ-EDR-CFG-001`, `REQ-EDR-CFG-002` | Variant calibration and provenance | Correct market calibration per variant; CRC-corrupt calibration falls back to last-known-good | Variant matrix + NVM corruption test | **Status**: Approved |
| `ATP-EDR-007` | Acceptance | `REQ-EDR-ENV-001` | Environmental, EMC and crash-pulse immunity | No locked-record corruption or evidence loss within qualified envelope | UN R10, ISO 16750/LV 124 and shock chamber | **Status**: Approved |
| `STP-EDR-001` | System | `SYS-EDR-001` | Vehicle-level evidence and safety goal | Complete, locked, time-aligned evidence after crash; safe stop unaffected | Full-vehicle HIL | **Status**: Approved |
| `STP-EDR-002` | System | `HAZ-EDR-001` | HARA/TARA consistency | Every ASIL-D or TARA-high hazard has TSR and control allocation | Traceability and DFA review | **Status**: Approved |
| `STP-EDR-003` | System | `SYS-EDR-002`, `REQ-EDR-SAFE-002` | Allocation and FFI closure | Capture/latching independent of `HPC-CENTRAL` and update plane; shared safety-island DFA documented | Integrated network + power fault bench | **Status**: Approved |
| `ITP-EDR-001` | Integration | `ARCH-EDR-HWE-001` | Hardware boundary and atomic commit | Independent supply/clock, NVM isolation, power-cut-safe commit | Board-level fault injection | **Status**: Approved |
| `ITP-EDR-002` | Integration | `REQ-EDR-IF-001`, `REQ-EDR-SWE-001` | E2E and SecOC channel interaction | CRC/counter/DataID and SecOC MAC/freshness enforced; stale PDUs flagged degraded | Bus fault and replay injector | **Status**: Approved |
| `ITP-EDR-003` | Integration | `ARCH-EDR-SWC-001`, `REQ-EDR-IF-002` | StbM, Dem and routed UDS integration | Time-sync status, DTC reporting and DoIP-routed read-only DID access consistent | Island + gateway co-sim | **Status**: Approved |
| `ITP-EDR-004` | Integration | `REQ-EDR-SAFE-003` | Clock-loss and degraded-evidence handling | Locked record preserved with local monotonic counter and drift flag | Clock fault injection | **Status**: Approved |
| `ITP-EDR-005` | Integration | `REQ-EDR-SEC-002` | Debug closure and boot-state gating | JTAG/debug read blocked in production; retrieval gated by secure-boot attestation | Debugger and attestation bench | **Status**: Approved |
| `UTP-EDR-001` | Unit | `MOD-EDR-001` | Module contracts and defensive guards | Circular index wrap, sample rates, trigger debounce, dual-inverted commit and MAC/counter checks match spec | C unit harness | **Status**: Approved |
| `UTP-EDR-002` | Unit | `MOD-EDR-002` | MISRA/CERT and boundary tests | Zero dynamic allocation, bounded loops, static analysis clean, branch/MC/DC target met | Static analysis + unit tests | **Status**: Approved |

### 4.3 Status Gates and Implements-Directive Guard

1. `**Status**: Approved` on every `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` artifact is the promotion gate; no draft artifact may be traced as closed.
2. `Implements`-directive guard: a lower-level artifact may claim `Implements: <parent-ID>` only when the parent is Approved, the derived ID appears in the bidirectional traceability matrix below, and its paired test artifact has a pass criterion. Direct jumps from `DOM`/`SYS.1` to `MOD` without `SYS.2`/`SWE.1`/`SWE.2` are rejected.
3. Every `REQ-EDR-*` maps to at least one `ATP-EDR-*`; every `SYS-EDR-*` to `STP-EDR-*`; every `ARCH-EDR-*` to `ITP-EDR-*`; every `MOD-EDR-*` to `UTP-EDR-*`.
4. Joint functional-safety and CSMS/TARA sign-off is required for `HAZ-EDR-001`, `STP-EDR-003` and `ATP-EDR-004` because the recorder shares supply, clock and NVM with `ECU-SY-SAFE`.

### 4.4 Bidirectional Traceability Excerpt

| Use case | REQ | ATP | SYS / HAZ | STP | ARCH | ITP | MOD | UTP |
|---|---|---|---|---|---|---|---|---|
| `UC-EDR-001`, `UC-EDR-002` | `REQ-EDR-FUN-001`..`003`, `REQ-EDR-PERF-001`, `REQ-EDR-IF-001` | `ATP-EDR-001`, `ATP-EDR-002` | `SYS-EDR-001`, `SYS-EDR-002`, `HAZ-EDR-001` | `STP-EDR-001`, `STP-EDR-002`, `STP-EDR-003` | `ARCH-EDR-HWE-001`, `ARCH-EDR-SWC-001` | `ITP-EDR-001`, `ITP-EDR-002` | `MOD-EDR-001`, `MOD-EDR-002` | `UTP-EDR-001`, `UTP-EDR-002` |
| `UC-EDR-003` | `REQ-EDR-PERF-002`, `REQ-EDR-SAFE-001`, `REQ-EDR-ENV-002` | `ATP-EDR-003`, `ATP-EDR-004` | `SYS-EDR-001`, `HAZ-EDR-001` | `STP-EDR-001`, `STP-EDR-002` | `ARCH-EDR-HWE-001`, `ARCH-EDR-SWC-001` | `ITP-EDR-001` | `MOD-EDR-001`, `MOD-EDR-002` | `UTP-EDR-001`, `UTP-EDR-002` |
| `UC-EDR-004` | `REQ-EDR-SEC-001`, `REQ-EDR-SEC-002`, `REQ-EDR-DIAG-001`..`002`, `REQ-EDR-IF-002` | `ATP-EDR-004`, `ATP-EDR-005` | `SYS-EDR-002`, `HAZ-EDR-001` | `STP-EDR-003` | `ARCH-EDR-SWC-001` | `ITP-EDR-003`, `ITP-EDR-005` | `MOD-EDR-001`, `MOD-EDR-002` | `UTP-EDR-001`, `UTP-EDR-002` |
| `UC-EDR-005` | `REQ-EDR-SAFE-002`..`003`, `REQ-EDR-CFG-001`..`002`, `REQ-EDR-ENV-001` | `ATP-EDR-006`, `ATP-EDR-007` | `SYS-EDR-002`, `HAZ-EDR-001` | `STP-EDR-002`, `STP-EDR-003` | `ARCH-EDR-HWE-001` | `ITP-EDR-004` | `MOD-EDR-001` | `UTP-EDR-001` |

### 4.5 V-Model Development and Verification Arms

```mermaid
flowchart LR
  DOM["DOM REQ-EDR-DOM-001"] --> SYS1["SYS.1 SYS-EDR-001"]
  SYS1 --> HAZ["HAZ HAZ-EDR-001"]
  HAZ --> SYS2["SYS.2 SYS-EDR-002"]
  SYS2 --> HWE["HWE ARCH-EDR-HWE-001"]
  SYS2 --> SWE1["SWE.1 REQ-EDR-SWE-001"]
  SWE1 --> SWE2["SWE.2 ARCH-EDR-SWC-001"]
  SWE2 --> SWE3["SWE.3 MOD-EDR-001"]
  SWE3 --> SWE4["SWE.4 MOD-EDR-002"]
  DOM -. "paired" .-> A1["ATP-EDR-006"]
  SYS1 -. "paired" .-> S1["STP-EDR-001"]
  HAZ -. "paired" .-> S2["STP-EDR-002"]
  SYS2 -. "paired" .-> S3["STP-EDR-003"]
  HWE -. "paired" .-> I1["ITP-EDR-001"]
  SWE1 -. "paired" .-> I2["ITP-EDR-002"]
  SWE2 -. "paired" .-> I3["ITP-EDR-003"]
  SWE3 -. "paired" .-> U1["UTP-EDR-001"]
  SWE4 -. "paired" .-> U2["UTP-EDR-002"]
```

Diagram 3 shows bidirectional pairing for `REQ-EDR-DOM-001` through `MOD-EDR-002`.

---

## 5. SWC Partitioning and Operating-State Machine (SWE.2)

| Dossier SWC ID | Baseline D8 SWC refinement | Partition / runnable / trigger | Interface contract | ASIL / SEC |
|---|---|---|---|---|
| `SWC-EDR-CAP` | Refines `SWC-SY-EDRCAP` capture path | AUTOSAR CP ASIL-D partition; `PreCrashCapture_Run` 10 Hz cyclic, `CrashCapture_Run` 100 Hz on trigger | Consumes CAN FD E2E/SecOC dynamics, StbM time, crash pulse; outputs `PreCrashFrame`, `DeltaVSample`, `ChannelHealth` | ASIL-D |
| `SWC-EDR-LATCH` | Refines `SWC-SY-EDRCAP` lock/commit path | AUTOSAR CP ASIL-D partition; `TriggerArbiter_Run` on event, `WriteOnceCommit_Run` on End of Event | Consumes `PreCrashFrame`, `DeltaVSample`, HSM MAC verdict; outputs `LockedEventRef`, `MultiEventCount`, `DemEventRef` | ASIL-D / SEC |
| `SWC-EDR-RETR` | Read-only diagnostic retrieval adaptor | AUTOSAR CP SEC partition; `AuthGate_Run` on UDS indication, `EvidenceRead_Run` on `0x22` DID | Consumes `ECU-SY-DCM` authenticated request, `LockedEventRef`; outputs signed response payload or NRC `0x33`/`0x34` | SEC / ASIL-D |
| `SWC-EDR-TSYNC` | Timebase and storage-health supervision | AUTOSAR CP ASIL-D partition; `TimeHealth_Run` cyclic 100 ms, `NvmVerify_Run` on commit | Consumes StbM/gPTP sync status and NVM CRC/MAC results; outputs `TimebaseStatus`, `StorageHealth`, Dem degradation event | ASIL-D / SEC |

**Operating modes of `ECU-SY-EDR`:**

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> CAPTURING: NVM CRC and HSM self-test pass
  INIT --> DEGRADED: Self-test or calibration CRC fail
  CAPTURING --> TRIGGERED: Velocity change or restraint trigger
  CAPTURING --> DEGRADED: Timebase or channel degradation
  TRIGGERED --> COMMITTING: End of Event Time or 250 ms reached
  COMMITTING --> LOCKED: Dual-inverted CRC and MAC verify pass
  COMMITTING --> DEGRADED: Commit verify fail
  LOCKED --> RETRIEVING: Authenticated UDS 0x29 or 0x27 and 0x22
  RETRIEVING --> LOCKED: Response complete or denied
  LOCKED --> CAPTURING: Unlocked capacity remains for next event
  DEGRADED --> CAPTURING: Fault cleared and health re-verified
```

Diagram 4 realises `UC-EDR-001`..`005` with explicit degraded and locked branches; no state grants write access to a locked record.

---

## 6. Per-SWC Design (SWE.3 / SWE.4)

### 6.1 `SWC-EDR-CAP` — Circular Pre-Crash Capture and Crash Sampling

**Architecture (SWE.2/SWE.3):**

```mermaid
flowchart LR
  DYN["CAN FD dynamics E2E and SecOC"] --> CHK["ChannelHealth and freshness gate"]
  PULSE["Crash pulse and restraint hardwired"] --> TRIG["TriggerArbiter_Run"]
  STB["StbM gPTP time"] --> TS["Timestamp and sequence allocator"]
  CHK --> PRE["PreCrashCapture_Run 10 Hz circular buffer -20 to 0 s"]
  CHK --> CR["CrashCapture_Run 100 Hz 0 to 250 ms"]
  TS --> PRE
  TS --> CR
  PRE --> TZ["Time-zero freeze and window alignment"]
  CR --> TZ
  TRIG --> TZ
  TZ --> OUT["PreCrashFrame and DeltaVSample to SWC-EDR-LATCH"]
  CHK -- "Invalid or stale PDU" --> FLAG["Degraded channel flag to Dem"]
```

Diagram 5 cites `REQ-EDR-FUN-001`, `REQ-EDR-FUN-003`, `REQ-EDR-IF-001` and 49 CFR 563.7 timing.

**Decision with explicit fail-safe branch:**

```mermaid
flowchart TD
  SAMPLE["Sample received with timestamp"] --> FRESH{"E2E CRC counter DataID and SecOC freshness valid"}
  FRESH -- "No" --> SAFE["Substitute marked-invalid sample and latch degraded channel flag"]
  SAFE --> KEEP["Preserve last valid CRC-protected buffer and timebase continuity"]
  FRESH -- "Yes" --> WIN{"Within -20 to 0 s or 0 to 250 ms window"}
  WIN -- "No" --> DROP["Drop out-of-window sample and log sequence anomaly"]
  WIN -- "Yes" --> WRITE["Write bounded static slot and increment monotonic sequence"]
  WRITE --> TRIG{"Trigger threshold > 8 km/h in 150 ms or restraint deployed"}
  TRIG -- "Yes" --> FREEZE["Fix time zero and request SWC-EDR-LATCH write-once commit"]
  TRIG -- "No" --> SAMPLE
```

Diagram 6 realises `UC-EDR-001`/`UC-EDR-002` with fail-safe sample degradation instead of silent corruption.

### 6.2 `SWC-EDR-LATCH` — Trigger Arbitration and Write-Once Commit Sequence

```mermaid
sequenceDiagram
  participant CAP as "SWC-EDR-CAP"
  participant LAT as "SWC-EDR-LATCH"
  participant HSM as "ECU-SY-HSM"
  participant NVM as "Write-once NVM"
  participant DEM as "ECU-SY-DEM"
  participant SAFE as "ECU-SY-SAFE"
  CAP->>LAT: Trigger verdict and time-zero timestamp
  LAT->>SAFE: Confirm safety-island event and supply hold-up
  SAFE-->>LAT: Hold-up active and safe gate unaffected
  LAT->>HSM: Request MAC over canonical event record and monotonic counter
  HSM-->>LAT: MAC and counter increment verdict
  alt Dual-inverted CRC and MAC commit succeeds
    LAT->>NVM: Write slot A with CRC and MAC
    LAT->>NVM: Write inverted mirror slot B with CRC and MAC
    NVM-->>LAT: Read-back verification pass
    LAT->>NVM: Set write-once lock bit and multi-event count
    LAT->>DEM: Report event stored and complete-file flag
  else Power cut or CRC or MAC verification fail
    LAT->>NVM: Select last-known-good locked slot
    LAT->>DEM: Report SY_EDR_STORAGE_FAULT and degraded evidence
  end
```

Diagram 7 cites `REQ-EDR-SAFE-001`, `REQ-EDR-SEC-001`, `REQ-EDR-PERF-002` and 49 CFR 563.9(a) memory lock.

**MISRA C:2025 / CERT C-oriented commit pattern (`MOD-EDR-001` / `MOD-EDR-002`):**

```c
#include <stdint.h>
#include <stdbool.h>

#define EDR_SLOT_COUNT      3U
#define EDR_CRC_INIT        0xFFFFU
#define EDR_COMMIT_MAGIC    0xA5A55A5AUL

typedef struct {
    uint32_t magic;
    uint32_t seq_no;
    uint16_t crc16;
    uint16_t reserved;
    uint8_t  payload[256];
} EdrEventSlot;

static EdrEventSlot edr_slot[EDR_SLOT_COUNT];
static uint32_t edr_locked_count = 0U;

static uint16_t edr_crc16(const uint8_t *data, uint16_t len)
{
    uint16_t crc = EDR_CRC_INIT;
    uint16_t i;
    for (i = 0U; i < len; ++i) {          /* bounded loop, no recursion */
        uint8_t mask;
        crc ^= (uint16_t)data[i] << 8U;
        for (mask = 0x80U; mask != 0U; mask >>= 1U) {
            if ((crc & 0x8000U) != 0U) {
                crc = (uint16_t)((crc << 1U) ^ 0x1021U);
            } else {
                crc = (uint16_t)(crc << 1U);
            }
        }
    }
    return crc;
}

bool Edr_CommitLocked(uint32_t idx, uint32_t seq_no)
{
    bool ok = false;
    if ((idx < EDR_SLOT_COUNT) && (edr_locked_count < EDR_SLOT_COUNT)) {
        EdrEventSlot *s = &edr_slot[idx]; /* static allocation only */
        s->magic = EDR_COMMIT_MAGIC;
        s->seq_no = seq_no;
        s->crc16 = edr_crc16(s->payload, sizeof(s->payload));
        if ((s->magic == EDR_COMMIT_MAGIC) &&
            (s->crc16 == edr_crc16(s->payload, sizeof(s->payload)))) {
            edr_locked_count++;           /* monotonic, never decremented */
            ok = true;
        }
    }
    return ok;                            /* single exit, fail-safe false */
}
```

`UTP-EDR-002` checks bounded loops, absence of dynamic allocation, explicit initialisation, integer width safety, single-return style and read-back CRC verification.

### 6.3 `SWC-EDR-RETR` and `SWC-EDR-TSYNC` — Read-Only Retrieval and Health Supervision

```mermaid
sequenceDiagram
  participant TST as "Forensic tester over DoIP"
  participant DCM as "ECU-SY-DCM"
  participant RET as "SWC-EDR-RETR"
  participant TSY as "SWC-EDR-TSYNC"
  participant NVM as "Write-once NVM"
  TST->>DCM: 0x10 0x03 then 0x29 APCE Authentication
  DCM->>RET: Authenticated read request for EDR DID
  RET->>TSY: Query timebase sync status and storage health
  TSY-->>RET: Sync status and NVM CRC or MAC verdict
  alt Authenticated and record integrity valid
    RET->>NVM: Read locked event and chain-of-custody counter
    NVM-->>RET: Canonical event record plus MAC
    RET-->>DCM: 0x22 positive response with locked record
    DCM-->>TST: Positive response
  else Unauthenticated or integrity fail
    RET-->>DCM: NRC 0x33 or 0x34 or evidence-degradation response
    DCM-->>TST: Negative response
  end
  TST->>DCM: 0x2E or 0x2F write attempt on EDR DID
  DCM->>RET: Forward privileged write request
  RET-->>DCM: Deny with NRC 0x33 or 0x34 and emit security event
```

Diagram 8 cites `REQ-EDR-DIAG-001`, `REQ-EDR-DIAG-002`, `REQ-EDR-SEC-002` and `REQ-EDR-IF-002`.

---

## 7. Cross-Cutting Matrix: FFI, Diagnostics and Calibration Ledger

| Dimension | `ECU-SY-EDR` treatment | Trace / residual gap |
|---|---|---|
| Freedom from interference | No actuator output; capture/latch independent of `HPC-CENTRAL` and update plane; shared `SAFETY-ISLAND` domain with `ECU-SY-SAFE` documented in DFA per ISO 26262-9 Clause 7 | `REQ-EDR-SAFE-002`, `STP-EDR-003`; OEM DFA pending |
| Functional safety | ASIL-D *(assumption pending OEM HARA)*; ISO 26262-9:2018 decomposition never applied to safety goal; FTTI *(illustrative: <= 10 ms trigger detection)*; ISO 21448:2022 SOTIF not applicable to a pure recorder | `HAZ-EDR-001`, `ATP-EDR-002` |
| Cybersecurity / tamper evidence | HSM MAC, monotonic event counter, debug closure, read-only retrieval; UN R155 Annex 5 threats 21.1/20.5/28.2; ITU-T X.1380 cloud EDR guidance for any downstream forensic storage | `REQ-EDR-SEC-001`..`002`; OEM TARA pending |
| Diagnostics | `0x10`, `0x29` (preferred) / `0x27` (legacy fallback), `0x22` read-only DID, `0x19` DTC, NRC `0x33`/`0x34`; illustrative DTC `SY_EDR_STORAGE_FAULT`, `SY_EDR_LATCH_LOST`, receiver `U0140-87` (FTB `0x87`) | `REQ-EDR-DIAG-001`..`002`; OEM DTC allocation pending |
| Calibration ledger | 49 CFR 563.7/563.8 and GRSG 2021-32e values are sourced; trigger-to-freeze, hold-up, ambient, capacity and variant scope are *(illustrative)* or *(assumption)* with CRC fallback and last-known-good | `REQ-EDR-CFG-001`..`002`; OEM calibration freeze pending |

---

## Reality Cross-Check

- **Regulatory timing and format verified from primary text:** 49 CFR 563.5 defines *Event*, *EDR* and *Capture*; 563.7 Table I sets `0-250 ms` (or End of Event Time plus `30 ms`, whichever is shorter) at `100 Hz` for longitudinal delta-V, `0-300 ms` for maximum delta-V, and `-20 to 0 s` at `10 Hz` for pre-crash speed/throttle/service brake with a pre-2031 phase-in footnote retaining `-5.0 to 0 s` at `2 Hz`; 563.8 Table III sets `±3 ms` accuracy and `2.5 ms` resolution for time of maximum delta-V; 563.9(a) mandates locking deployment-event memory against overwrite. A 2026-05-18 Federal Register final rule documents the extension from `-5 s` at `2 Hz` to `-20 s` at `10 Hz` for seven pre-crash elements. These are binding US requirements, not merely illustrative targets.
- **UN GRSG / UN R160 alignment:** GRSG 2021-32e specifies `> 8 km/h` longitudinal/lateral velocity change within `<= 150 ms`, non-reversible restraint activation and VRU secondary safety system activation as trigger thresholds, and a non-volatile buffer for at least three events where the manufacturer chooses. UN R160 01 series (2023), Amend. 2 to R160r1 (lateral acceleration `500 Hz`, `-50 to +50 g`, `±10%`, `1 g`), the 2026 R160 Step 2 proposal and the 03-series proposal before GRSG's 132nd session (2026) show the international EDR framework is actively evolving; exact applicability to `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` remains an *(assumption)*.
- **Production reality and forensic limits:** Safety-island silicon (AURIX TC4x CSRM, S32G3) provides lockstep cores, private NVM and hardware security use cases including secure boot, secure key storage, device attestation and flight recorder, so write-once MAC-protected EDR capture is implementable on the derived host. UN R155 Annex 5 threat 21.1 and VehicleSec 2025 research on EDR tampering and forensic limitations confirm that tamper-evidence and chain-of-custody are essential and that no in-vehicle recorder alone guarantees admissibility; ITU-T X.1380 governs downstream cloud EDR storage.
- **Open gaps:** OEM HARA/TARA, CSMS evidence, market-by-market 49 CFR 563 / UN R160 / UN R169 applicability, exact FTTI/WCET and hold-up budgets, DTC allocation, EDR trigger threshold calibration, non-volatile capacity, SIEM/forensic schema and legal retrieval authorisation remain open. All non-sourced numeric values are *(illustrative)* or *(assumption)*.

## References

1. eCFR, *49 CFR § 563.5 — Definitions* — <https://www.ecfr.gov/current/title-49/section-563.5> — accessed 2026-12-26.
2. eCFR, *49 CFR § 563.7 — Data elements* — <https://www.ecfr.gov/current/title-49/section-563.7> — accessed 2026-12-26.
3. eCFR, *49 CFR § 563.8 — Data format* — <https://www.ecfr.gov/current/title-49/section-563.8> — accessed 2026-12-26.
4. eCFR, *49 CFR § 563.9 — Data capture* — <https://www.ecfr.gov/current/title-49/section-563.9> — accessed 2026-12-26.
5. US Federal Register, *Event Data Recorders (final rule amending pre-crash duration and sample frequency)*, 2026-05-18 — <https://www.federalregister.gov/documents/2026/05/18/2026-09849/event-data-recorders> — accessed 2026-12-26.
6. UNECE WP.29/GRSG, *ECE/TRANS/WP.29/GRSG/2021-32e — EDR data elements and trigger thresholds* — <https://unece.org/sites/default/files/2021-11/ECE-TRANS-WP.29-GRSG-2021-32e.pdf> — accessed 2026-12-26.
7. UNECE, *UN Regulation No. 160 Revision 1 — Event Data Recorder (EDR), 01 series* — <https://unece.org/transport/documents/2023/01/standards/un-regulation-no160-revision-1-event-data-recorder-edr-01> — accessed 2026-12-26.
8. UNECE, *E/ECE/TRANS/505/Rev.3/Add.159/Rev.1/Amend.2 — UN R160r1 Annex 4 Table 1 amendment* — <https://unece.org/sites/default/files/2025-01/R160r1am2e.pdf> — accessed 2026-12-26.
9. UNECE GRSG, *R160 EDR Step 2 (GRSG-131-06e)*, 2026-04 — <https://unece.org/sites/default/files/2026-04/GRSG-131-06e.pdf> — accessed 2026-12-26.
10. UNECE GRSG 132nd session, *ECE/TRANS/WP.29/GRSG/2026/38 — Proposal for 03 series of amendments to UN R160* — <https://unece.org/sites/default/files/2026-08/ECE-TRANS-WP.29-GRSG-2026-38e.pdf> — accessed 2026-12-26.
11. ISO, *ISO 26262-9:2018 — ASIL decomposition and dependent failure analysis* — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
12. ISO/SAE, *ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering* — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
13. EUR-Lex, *UN Regulation No. 155 [2025/5] (consolidated, in force 2025-01-10)* — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
14. ISO, *ISO 14229-1:2026 — Unified diagnostic services, application layer (Edition 4)* — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
15. ITU-T, *X.1380 (03/2023) — Security guidelines for cloud-based event data recorders in automotive environments* — <https://www.itu.int/epublications/zh/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en> — accessed 2026-12-26.
16. USENIX VehicleSec 2025, *research on EDR tampering and forensic limitations* — <https://usenix.org/system/files/vehiclesec25-setiadji.pdf> — accessed 2026-12-26.
17. Infineon, *AURIX TC4x Cyber Security Real-time Module training V1.0* — <https://www.infineon.com/dgdl/Infineon-AURIX_TC4x_Cyber_Security_Real-time_Module_V1.0.pdf-Training-v01_00-EN.pdf?fileId=8ac78c8c97a5967c0197a8eed9672a62> — accessed 2026-12-26.

