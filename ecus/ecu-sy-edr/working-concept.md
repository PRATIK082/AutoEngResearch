# ECU-SY-EDR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-edr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-edr.md).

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
