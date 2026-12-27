# ECU-CH-SRS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-srs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-srs.md).

## 3. Mandatory Requirement Types (8 Types, 32 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRS-FUN-001` | SYS.1 / SWE.1 | Detect deployable frontal, side and rollover crashes using internal accelerometers and PSI5 satellite sensors, establishing `time zero` per 49 CFR 563.5 | [eCFR 49 CFR 563.5](https://www.ecfr.gov/current/title-49/section-563.5) (sourced) | ASIL-D / P0 | `REQ-CH-SAF-003`, `UC-CH-006` | `ATP-SRS-001` sled and barrier tests; `STP-SRS-001` HIL crash replay | `UC-SRS-001`, `UC-SRS-002`, `UC-SRS-003` |
| `REQ-SRS-FUN-002` | SWE.1 / SWE.3 | Fire each squib loop only when main microcontroller, safety microcontroller and independent safing sensor all agree (AND gate), with dual isolated 18 V deployment rails | Dual-µC AND gating and safing FET architecture `[R26]` | ASIL-D / P0 | `REQ-CH-SAF-003`, `SF-CH-003` | `UTP-SRS-SAFING-001`, `STP-SRS-002` bit-flip injection | `UC-SRS-001`, `UC-SRS-002` |
| `REQ-SRS-FUN-003` | SYS.1 / SWE.2 | Broadcast E2E-protected crash-confirmed status to `ECU-EN-PWR` for post-crash HV disconnect and service isolation under UN R100 | D2 gap `G12`; [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) | ASIL-D / P0 | `REQ-CH-ENV-003` | `ITP-SRS-004` HV disconnect integration | `UC-SRS-004` |
| `REQ-SRS-FUN-004` | SWE.1 / SWE.3 | Record pre-crash and crash EDR data including longitudinal delta-V 0–250 ms at 100 samples/s and deployment times lockable against overwrite | [eCFR 49 CFR 563.7](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.7), [563.8](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.8), [563.9](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.9) (sourced) | ASIL-D / P0 | `REQ-CH-DIA-004` | `ATP-SRS-002` EDR retrieval and overwrite lock | `UC-SRS-005` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRS-PERF-001` | SYS.1 | Achieve sensing 10–15 ms, inflator signal 2–3 ms and bag inflation about 30 ms for a 48 km/h barrier frontal deployment *(sourced NASA assessment `[R28]`; OEM target pending)* | `[R28]`; 13 cm minus 30 ms criterion | ASIL-D / P0 | `REQ-CH-SAF-003` | `ATP-SRS-001` barrier and sled timing | `UC-SRS-001` |
| `REQ-SRS-PERF-002` | SYS.1 / SWE.1 | Report EDR deployment time, first-stage and nth-stage times over **0–250 ms with +/-2 ms accuracy and 1 ms resolution** | [eCFR 49 CFR 563.8 Table III](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.8) (sourced) | ASIL-D / P0 | `REQ-CH-DIA-004` | `ATP-SRS-002` EDR timing calibration | `UC-SRS-005` |
| `REQ-SRS-PERF-003` | SYS.2 / SWE.2 | Maintain capacitor autarkic deployment supply for **100–200 ms** after external battery severance and monitor capacitor charge in `OFF` mode *(sourced range)* | `[R26]`; `REQ-CH-ENV-005` | ASIL-D / P0 | `REQ-CH-ENV-002`, `REQ-CH-ENV-005` | `STP-SRS-003` battery-cut crash bench | `UC-SRS-001`, `UC-SRS-004` |
| `REQ-SRS-PERF-004` | SYS.2 / SWE.2 | Acquire PSI5 satellite frames at **125 kbps** (189 kbps optional) with 8–24 data bits plus parity or 3-bit CRC and 1 µs MCU timestamp resolution | [PSI5 overview](https://www.psi5.org/overview), `[R27]` (sourced) | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-SRS-002` PSI5 bus fault injection | `UC-SRS-001`, `UC-SRS-006` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRS-SAF-001` | SYS.1 | `SG-CH-03` prevent unintended restraint deployment; `SG-CH-04` prevent failure to deploy in a deployable crash; safe state = disable affected firing loop, latched airbag warning, retain unaffected loops | HARA pending; `REQ-CH-SAF-003` | ASIL-D / P0 | `REQ-CH-SAF-003`, `HAZ-CH-001` | `ATP-SRS-001`, `STP-SRS-002` | `UC-SRS-001`, `UC-SRS-006` |
| `REQ-SRS-SAF-002` | SYS.2 / HWE | Achieve ASIL-D unintended-deployment target **10^-8 /h** (public two-µC model-checking result) and hardware reference targets SPFM >= 99 %, LFM >= 90 %, PMHF < 10 FIT through dual µCs, safing FETs, dual isolated rails and lockstep | `[R26]`; [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-SAF-003`, `REQ-CH-PERF-005` | `STP-SRS-004` FMEDA and bit-flip campaign | `UC-SRS-001`, `UC-SRS-003` |
| `REQ-SRS-SAF-003` | SWE.1 / SWE.3 | Dual-inverted fire-enable storage plus hardware safing sensor gate; single-bit upsets shall not enable any squib driver | `REQ-CH-SAF-003`, `SF-CH-003` | ASIL-D / P0 | `REQ-CH-SAF-003` | `UTP-SRS-SAFING-001`, `UTP-SRS-SQUIB-001` | `UC-SRS-001`, `UC-SRS-003` |
| `REQ-SRS-SAF-004` | SYS.2 | Keep all pyrotechnic firing loops, safing FETs and capacitors inside the ACU ASIL-D island; no ZCU software partition may fire a squib without MPU-backed FFI evidence and independent safing (D2 gap `G4`) | ISO 26262-9:2018 Clause 6; ISO 26262-6:2018 7.4.9 | ASIL-D / P0 | `REQ-CH-SAF-005`, `G4`, `G7` | `STP-SRS-005` partitioning and FFI review | `UC-SRS-006` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRS-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images and rollback protection before enabling any squib driver | UN R155 / ISO/SAE 21434 against malicious restraint calibration | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-SRS-006` signed/unsigned image test | `UC-SRS-005` |
| `REQ-SRS-SEC-002` | SYS.2 / SWE.2 | Protect crash status and HV-disconnect PDUs with AUTOSAR E2E P05 + SecOC MAC and freshness value so forged crash messages cannot trigger HV contactor opening or MRM cancellation | `REQ-CH-SEC-002`; replay/spoofing TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-SRS-005` replay and MAC mismatch | `UC-SRS-004` |
| `REQ-SRS-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` crash-threshold writes and `0x31` pyro/capacitor routines unless UDS `0x27`/`0x29` authentication passes and pyro safing lockout is cleared by authenticated service reset | `REQ-CH-SEC-004`, `REQ-CH-DIA-004` | ASIL-D / SEC-P0 | `REQ-CH-SEC-004`, `REQ-CH-DIA-004` | `ITP-SRS-006` NRC `0x33`/`0x34` negative test | `UC-SRS-005` |
| `REQ-SRS-SEC-004` | SYS.2 | Block OTA activation while `CRASH_RESTRAINT` or `EDR_LOCKED` is set; log integrity events to `ECU-SY-EDR` / IDS | `REQ-CH-SEC-003`; UN R156 safe-state gate | ASIL-D / SEC-P1 | `REQ-CH-SEC-003` | `ATP-SRS-003` OTA inhibition test | `UC-SRS-005` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRS-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and DoIP ISO 13400 via gateway, with pyro routine allow-list | `REQ-CH-DIA-001`; [eCFR 49 CFR 563.9](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.9) memory lock | ASIL-D / P1 | `REQ-CH-DIA-001`, `REQ-CH-DIA-004` | `ITP-SRS-006` UDS conformance | `UC-SRS-005` |
| `REQ-SRS-DIA-002` | SWE.1 | Latch DTC plus freeze frame and drive the red airbag warning lamp for squib resistance out of range, capacitor charge fail, safing FET fault, internal/satellite accelerometer fault and PSI5 CRC loss | `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-SRS-002` fault-injection matrix | `UC-SRS-006` |
| `REQ-SRS-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for capacitor charge test, squib continuity check and safing-gate self-test only under authenticated standstill safing *(all DTC hex families illustrative)* | `REQ-CH-DIA-003`, `REQ-CH-SEC-004` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-SRS-007` routine and lockout test | `UC-SRS-005` |
| `REQ-SRS-DIA-004` | SYS.2 | Write tamper-evident EDR `time zero`, delta-V and deployment-time records (0–250 ms, +/-2 ms, 1 ms) to `ECU-SY-EDR`, disable pyro diagnostics until authenticated service reset, and report RXSWIN / calibration-signature DIDs | `REQ-CH-DIA-004`, `REQ-CH-DIA-005`; [eCFR 49 CFR 563.8](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.8), UN R156 | ASIL-D / P0 | `REQ-CH-DIA-004`, `REQ-CH-DIA-005` | `ATP-SRS-002`, `ATP-SRS-003` | `UC-SRS-005` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRS-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, enable crash-confirmed HV disconnect and service-isolation request to `ECU-EN-PWR` while retaining 12 V restraint and post-crash brake/steering availability | `REQ-CH-VAR-001`, D2 `G12` | ASIL-D / P0 | `REQ-CH-VAR-001` | `ITP-SRS-004` BEV HV isolation test | `UC-SRS-004` |
| `REQ-SRS-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, broadcast crash status to `ECU-CH-CA` / `ECU-CH-VDC` for MRM cancellation and post-crash standstill hold without altering squib discrimination | `REQ-CH-VAR-002` | ASIL-D / P0 | `REQ-CH-VAR-002` | `STP-SRS-007` crash-to-ADAS integration | `UC-SRS-004` |
| `REQ-SRS-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure squib loop count, seating/occupancy matrix and satellite placement via signed variant coding | `REQ-CH-VAR-003` | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-SRS-004` variant sled matrix | `UC-SRS-002` |
| `REQ-SRS-VAR-004` | SWE.2 / SWE.3 | Preserve one signed variant-coding source of truth so `ECU-CH-CRASH` / `ECU-CH-PED-PROT` reparenting into the ACU never drops safety goals, EDR records or `Implements` traces | `REQ-CH-VAR-004`, D2 `G7` | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-SRS-008` variant-matrix audit | `UC-SRS-005` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRS-IF-001` | SYS.2 / SWE.2 | Acquire satellite sensors over two-wire **PSI5 v2.3** (125 kbps nominal, 189 kbps optional, Manchester current modulation, 8–24 data bits + parity or 3-bit CRC, ~50 mA quiescent, +20 mA data sink, 1 µs MCU timestamp) | [PSI5 overview](https://www.psi5.org/overview), `[R27]` (sourced) | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-SRS-002` PSI5 conformance and CRC fault injection | `UC-SRS-001`, `UC-SRS-006` |
| `REQ-SRS-IF-002` | SWE.1 | Publish `CH_CRASH_Pulse`, `CH_SRS_FireCmd`, `CH_SRS_CrashConfirmed`, `CH_SRS_HVDisconnectReq` with explicit units, scaling and E2E P05 supervision | D2 §6 `ECU-CH-SRS` signal list | ASIL-D / P0 | `REQ-CH-IF-003`, `REQ-CH-IF-004` | `ITP-SRS-004` signal matrix and timeout test | `UC-SRS-004` |
| `REQ-SRS-IF-003` | SWE.1 | Supervise each squib loop resistance and capacitor voltage through dedicated ADC channels with open/short and leakage thresholds *(illustrative)* | `[R26]`; `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `UTP-SRS-SQUIB-001`, `STP-SRS-002` | `UC-SRS-006` |
| `REQ-SRS-IF-004` | SWE.2 | Accept external crash or pedestrian-impact indications from `ECU-CH-CRASH` / `ZCU-FL` only as plausibility inputs with E2E + SecOC; external messages alone shall never enable a firing FET | D2 `G4`, `G7`; `REQ-CH-SEC-002` | ASIL-D / P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-004` | `STP-SRS-005` spoofed-crash rejection | `UC-SRS-003`, `UC-SRS-006` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRS-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so radiated or conducted disturbance cannot cause unintended squib firing or inhibit deployment | `REQ-CH-ENV-001`; UN R10 | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-SRS-008` EMC chamber with armed squib simulators | `UC-SRS-003`, `UC-SRS-006` |
| `REQ-SRS-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip and jump-start while maintaining capacitor charge and no unintended firing | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-SRS-009` supply transient bench | `UC-SRS-006` |
| `REQ-SRS-ENV-003` | SYS.2 / HWE | Feed ACU critical rail from `PWR-LV-CRITICAL` independent of comfort shedding; one eFuse trip shall never remove both firing capacitor charge and post-crash 12 V hold | `REQ-CH-ENV-003`, D2 `G13` | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-SRS-004` power fault injection | `UC-SRS-004` |
| `REQ-SRS-ENV-004` | HWE / SWE.1 | Maintain capacitor ESR, squib resistance calibration and crash discriminators over -40 to +85 C ambient *(assumption)* with low-temperature current-to-deployment margin proof | `REQ-CH-ENV-005` | ASIL-D / P1 | `REQ-CH-ENV-005` | `ATP-SRS-005` temperature sled matrix | `UC-SRS-001` |

---
