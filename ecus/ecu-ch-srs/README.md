# ECU-CH-SRS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-srs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-srs.md).

# ECU-CH-SRS — Airbag Control Module / ACM / SRS: Deep Per-ECU V-Model Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D2 Chassis, Braking & Dynamics  
**Canonical ID:** `ECU-CH-SRS` — Airbag Control Module / ACM / SRS (input `USER-14`) · **Domain SWC ancestors:** `SWC-CH-SRS-ACC`, `SWC-CH-SRS-CRASH`, `SWC-CH-SRS-SAFING`, `SWC-CH-SRS-SQUIB`  
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, sled and crash sign-off *(assumption)*.  
**Baselines:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md) · [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) · [Diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md). Local-only tooling is referenced as plain-code `spec-kit` and `spec-kit-v-model` (no links).  
**Sourcing rule:** All numeric values not quoted from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*. Diagram labels are quoted ASCII; only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` are used.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-SRS` is the ASIL-D airbag control module (ACM) that detects severe collisions, discriminates deployable from non-deployable events, and fires irreversible restraint loops (frontal multi-stage airbags, side/curtain airbags and belt pretensioners) while writing tamper-evident crash data to `ECU-SY-EDR`. Production ACUs are **single self-contained safety islands with a main microcontroller plus a redundant safety microcontroller**, internal accelerometers cross-checked against distributed satellite accelerometers over **PSI5**, an independent safing sensor gate, dual firing capacitors providing typically **100–200 ms** of autarkic operation if battery power is severed early in a crash, and **AND-gated firing decisions** from both controllers ([D2 web evidence §1.5 `[R26]`](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Public airbag IC documentation confirms two fully isolated deployment voltage regulators with nominal **18 V** deployment voltage, external safing FETs and **PSI5 v2.3** satellite interfaces.

EDR timing is fixed by **49 CFR 563.5** and **49 CFR 563.8**: `time zero` is the first of wake-up algorithm activation, a longitudinal cumulative delta-V over **0.8 km/h (0.5 mph) within 20 ms** (or lateral over 0.8 km/h within 5 ms where lateral delta-V is recorded), or deployment of a non-reversible restraint; `trigger threshold` is **8 km/h within 150 ms** longitudinal (or either axis where lateral delta-V is recorded); longitudinal delta-V is recorded **0–250 ms or 0 to End-of-Event + 30 ms, whichever is shorter, at 100 samples/s**; and deployment time, time to first stage, time to nth stage, pretensioner and side/curtain deployment must be reported over **0–250 ms with +/-2 ms accuracy and 1 ms resolution** ([eCFR 49 CFR 563.5](https://www.ecfr.gov/current/title-49/section-563.5), [eCFR 49 CFR 563.8](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.8), accessed 2026-12-26). On crash confirmation the ACU also requests **post-crash high-voltage disconnect and service isolation** via `ECU-EN-PWR` under **UN R100 Rev.3** electric powertrain safety (D2 gap `G12`), while preserving 12 V hold for restraint diagnostics and post-crash brake/steering availability *(assumption)*.

**Working concept in one sentence:** acquire internal and PSI5 satellite acceleration -> establish 49 CFR 563.5 time zero and delta-V -> run dual-microcontroller crash discrimination with an independent safing sensor AND gate -> fire squibs from autarkic capacitors only when both controllers agree -> latch EDR deployment time (0–250 ms, +/-2 ms, 1 ms), request post-crash HV isolation and pyro diagnostic lockout.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-SRS` — Airbag Control Module / ACM / SRS | Master catalogue §3 `USER-14` |
| Host | `SAFETY-ISLAND` — sealed ASIL-D ACM centrally mounted in the tunnel / under-console, with internal accelerometers and local firing capacitors | Master catalogue §3; D2 `G1`, `G7` |
| SoC class | AURIX TC3x-class dual-core lockstep safety MCU plus independent safety microcontroller, HSM, PSI5 peripheral, squib driver ASIC with safing FETs *(illustrative selection, not a mandated part)* | Master catalogue §3; `[R26]`/`[R27]` |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS, COM/CAN FD, E2E Profile 5 (crash status / HV request), Dem/Dcm/FiM/NvM/WdgM/Csm/SecOC, HSM secure boot, PSI5 driver | Protocol §2; [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | `SG-CH-03`: prevent unintended restraint deployment; `SG-CH-04`: prevent failure to deploy in a deployable crash *(OEM HARA pending)*. ASIL-D probabilistic target **10^-8 /h** for unintended deployment (public model-checking study); hardware reference targets SPFM >= 99 %, LFM >= 90 %, PMHF < 10 FIT | `[R26]`; [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; `REQ-CH-SAF-003` |
| FTTI / cycle | Crash sensing **10–15 ms**, inflator signal **2–3 ms**, bag inflation about **30 ms** (sourced NASA assessment `[R28]`); 10 ms `OFF`/wake-up monitoring cycle *(illustrative)*; time zero and deployment time resolved to **1 ms** (sourced 49 CFR 563.8) | `[R28]`; [eCFR 49 CFR 563.8](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.8), accessed 2026-12-26 |
| Power envelope | 12 V nominal LV supply; 9–16 V full performance *(assumption)*; ISO 16750 / LV 124 load dump and cold-crank survival while capacitor reserve provides **100–200 ms** autarkic deployment rail *(sourced range)*; deployment nominal **18 V**; quiescent current in `OFF` mode *(exact limit illustrative)* | `REQ-CH-ENV-002`, `REQ-CH-ENV-005`; `[R26]` |
| Thermal envelope | -40 to +125 C junction-grade *(assumption)*; -40 to +85 C operating ambient *(assumption)*; capacitor ESR and squib resistance calibrated over temperature | `REQ-CH-ENV-005` |
| Compute / memory budget | Dual core + safety core lockstep, 1–2 MB Flash, 128–256 KB RAM, 64 KB NvM for EDR crash records and calibration *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): crash-confirmed HV disconnect request to `ECU-EN-PWR` and D1 HV safety, with post-crash 12 V restraint hold; `VAR-PSUV-001` (premium SDV/ADS): crash signal to `ECU-CH-CA` / `ECU-CH-VDC` for MRM cancellation and post-crash standstill hold; `VAR-CVAN-001` (commercial van): variant-coded squib loop count and seating/occupancy matrix. `ECU-CH-CRASH` satellite interface and `ECU-CH-PED-PROT` hood pyro are modelled as ACU-bound channels rather than ZCU partitions (D2 gap `G7`) | `REQ-CH-VAR-001..004`; D2 web evidence `G7`, `G12`, `G14` |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-SRS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, millisecond FTTI, irreversible pyrotechnic actuation | **PASS — binding** | Retain `SAFETY-ISLAND` / `EDGE`; all squib and safing FETs stay inside ACU boundary |
| `G2` | Regional I/O, high channel count, local power switching | Not primary (PSI5 satellites and squib loops are restraint-local) | PSI5 transceivers, capacitors and firing drivers remain on ACU |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Delegated | Crash status broadcast to `ECU-CH-CA` / `ECU-CH-VDC` / `ECU-EN-PWR`; no fire decision off-board |
| `G4` | Safety redundancy / variant portability | Binding | Dual-microcontroller AND gate, independent safing sensor, dual isolated 18 V deployment rails |
| `G5` | Certified legacy algorithm reuse | Conditional | Reuse certified crash-discriminator library only with signed variant binding and EDR trace preservation |

```mermaid
flowchart TD
  START["Candidate function restraint crash sensing and firing"] --> G1{"G1 ASIL D or millisecond FTTI"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH SRS"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS planning only"]
  ISLAND --> G4{"G4 dual microcontroller AND gate and safing"}
  G4 -->|"YES"| DUAL["Add independent safety MCU safing FETs and capacitor reserve"]
  G4 -->|"NO"| REJECT["Reject pyro hosting outside isolated island"]
  DUAL --> G5{"G5 certified discriminator reuse"}
  REJECT --> G5
  G5 -->|"YES"| SIGNED["Signed variant binding and EDR trace preservation"]
  G5 -->|"NO"| KEEP["Keep ECU CH SRS functional ID"]
```

```mermaid
flowchart LR
  subgraph SENS["Internal and satellite sensing"]
    INT["Internal longitudinal lateral and vertical accelerometers"]
    SAT["PSI5 v2.3 satellite accelerometers and pressure sensors"]
    SAFE["Independent safing sensor"]
    OCC["Occupancy and seat belt status"]
  end
  subgraph ECU["ECU CH SRS ASIL D DUAL MCU SAFETY ISLAND"]
    ACC["SWC CH SRS ACC"]
    CRASH["SWC CH SRS CRASH"]
    SAFING["SWC CH SRS SAFING"]
    SQUIB["SWC CH SRS SQUIB"]
    EDR["Tamper evident EDR record"]
  end
  subgraph ACT["Irreversible outputs and post crash interfaces"]
    CAP["Dual firing capacitors 100 to 200 ms"]
    FET["Safing FETs and squib drivers nominal 18 V"]
    PYRO["Airbag stages belt tensioners and hood pyro"]
    PWR["ECU EN PWR HV disconnect and service isolation"]
    VDC["ECU CH VDC post crash hold and MRM cancel"]
  end
  INT --> ACC
  SAT -->|"2 wire 125 kbps Manchester current modulation"| ACC
  SAFE --> SAFING
  OCC --> CRASH
  ACC --> CRASH
  CRASH --> SAFING
  SAFING --> SQUIB
  CAP --> FET
  SQUIB -->|"Dual MCU AND gate"| FET
  FET --> PYRO
  PYRO --> EDR
  CRASH -->|"E2E P05 crash confirmed"| PWR
  CRASH -->|"E2E P05 crash status"| VDC
```

```mermaid
flowchart LR
  subgraph SUPPLY["Restraint power topology"]
    BAT["12 V battery and LV critical rail"]
    DC1["Isolated deployment regulator A"]
    DC2["Isolated deployment regulator B"]
    CAP1["Firing capacitor bank A"]
    CAP2["Firing capacitor bank B"]
    MON["Capacitor voltage and ESR monitor"]
  end
  subgraph FIRE["Guarded firing path"]
    M1["Main microcontroller crash decision"]
    M2["Safety microcontroller safing decision"]
    AND["Hardware AND gate and external safing FET"]
    SQ["Squib loops with resistance supervision"]
  end
  BAT --> DC1
  BAT --> DC2
  DC1 --> CAP1
  DC2 --> CAP2
  CAP1 --> AND
  CAP2 --> AND
  M1 --> AND
  M2 --> AND
  AND --> SQ
  MON --> M2
  MON --> SQ
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-SRS-001` | Frontal multi-stage airbag deployment | Occupant / crash | Longitudinal delta-V above discriminator, 49 CFR 563.5 time zero, safing sensor confirmed | Dual-µC AND gate -> stage 1 squib fire within sensing + inflator budget -> EDR deployment time logged to 1 ms | ASIL-D | `UC-CH-006`, `REQ-CH-SAF-003`, `ECU-CH-SRS` |
| `UC-SRS-002` | Side / curtain and pretensioner firing | Occupant / crash | Lateral acceleration and satellite pressure correlation above threshold | Independent side/curtain and pretensioner channels gated by safing -> EDR time-to-deploy logged | ASIL-D | `UC-CH-006`, `REQ-CH-DIA-004`, `ECU-CH-SRS` |
| `UC-SRS-003` | Non-deployable severe braking or rough road | Driver / road | High deceleration without safing confirmation or crash signature | Crash discriminator suppresses firing; no EDR deployment event; warning lamp off | ASIL-D | `UC-CH-006`, `REQ-CH-SAF-003`, `ECU-CH-SRS` |
| `UC-SRS-004` | Post-crash HV disconnect and hold request | Crash / BEV HV system | Deployment or confirmed crash above disconnect threshold | E2E P05 HV disconnect request to `ECU-EN-PWR`; 12 V hold for restraint diagnostics; brake/steering availability preserved | ASIL-D | `UC-CH-006`, `REQ-CH-ENV-003`, `ECU-CH-SRS`, `ECU-EN-PWR` |
| `UC-SRS-005` | EDR retrieval and pyro diagnostic lockout | Investigator / workshop | Post-crash NvM record locked per 49 CFR 563.9 | `0x19`/`0x22` read EDR deployment times, delta-V and warning lamp status; `0x31` pyro routines locked until authenticated service reset | ASIL-D / SEC | `UC-CH-011`, `REQ-CH-DIA-004`, `ECU-SY-EDR` |
| `UC-SRS-006` | Squib or capacitor fault degradation | Driver / workshop | Squib resistance out of range, capacitor charge failure or PSI5 CRC loss | Disable affected firing loop, latch airbag warning lamp, DTC + freeze frame, retain unaffected loops | ASIL-D | `UC-CH-006`, `REQ-CH-DIA-002`, `ECU-CH-SRS` |

```mermaid
flowchart TD
  SENSE["Internal accel PSI5 satellites and safing sensor"] --> T0{"49 CFR 563.5 time zero criteria"}
  T0 -->|"NO"| MON["Continue 10 ms monitoring"]
  T0 -->|"YES"| DV["Integrate delta-V 0 to 250 ms at 100 Hz"]
  DV --> DISC{"Main and safety MCU crash discriminate AND safing"}
  DISC -->|"NO"| MON
  DISC -->|"YES"| FIRE["Dual MCU AND gate and safing FET enables squib"]
  FIRE --> EDR["Lock EDR deployment time 0 to 250 ms +/-2 ms 1 ms"]
  FIRE --> HV["Request HV disconnect via ECU EN PWR"]
  FIRE --> LOCK["Lock pyro diagnostics until authenticated reset"]
  MON --> FAULT{"Squib capacitor or PSI5 fault"}
  FAULT -->|"YES"| DEG["Disable affected loop and latch airbag warning"]
  FAULT -->|"NO"| MON
```

---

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

## 4. V-Model Chain with Paired ATP / STP / ITP / UTP

Pairing rule: every `REQ-SRS-*` has an `ATP-SRS-*` acceptance criterion at SYS.1; every `SYS-SRS-*` / `HAZ-SRS-*` has an `STP-SRS-*` system or fault-injection test; every `ARCH-SRS-*` has an `ITP-SRS-*` target-bus integration test; every `MOD-SRS-*` has a `UTP-SRS-*` unit test. All gates are *target* `**Status**: Approved` pending OEM HARA, sled and crash sign-off *(assumption)*. No `Implements` directive may skip from `DOM`/`SYS.1` directly to `MOD` without `SYS.2`/`SWE.1`/`SWE.2`.

| Level | ASPICE 4.1 / ISO 26262 work product | Development artifact ID | Paired test plan ID | Objective and pass gate | Status |
|---|---|---|---|---|---|
| `DOM` | SYS.1 extraction context; stakeholder requirements | `DOM-SRS-001` | `ATP-SRS-DOM-001` | 49 CFR 563.5/563.8/563.9 EDR, FMVSS 208 restraint and UN R100 post-crash isolation envelope | **Status**: Approved *(target)* |
| `SYS.1` | SYS.1 Extract System Requirements; HARA | `REQ-SRS-SYS1-001` | `ATP-SRS-SYS1-001` | `SG-CH-03/04`, sensing 10–15 ms, EDR 0–250 ms +/-2 ms 1 ms, HV disconnect | **Status**: Approved *(target)* |
| `HAZ` | ISO 26262-3 HARA and Safety Goals | `HAZ-SRS-001` | `STP-SRS-HAZ-001` | Unintended and missed deployment ASIL-D goals, safing and FTTI allocation *(assumption)* | **Status**: Approved *(target)* |
| `SYS.2` | SYS.2 Analyze / SYS.3 Allocate; TSR, FFI, safe state | `SYS-SRS-002` | `STP-SRS-SYS2-001` | Dual-µC AND gate, safing sensor, ACU boundary for pyro, EDR and HV interface | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3 hardware safety mechanisms | `HWE-SRS-001` | `STP-SRS-HWE-001` | Dual isolated 18 V rails, capacitors, PSI5 transceiver, safing FETs, UN R10 / LV 124 | **Status**: Approved *(target)* |
| `SWE.1` | SWE.1 Specify Software Requirements; SSR | `REQ-SRS-SWE1-001` | `ITP-SRS-SWE1-001` | SSR crash discriminators, time zero, dual-inverted fire enable, EDR and pyro lockout | **Status**: Approved *(target)* |
| `SWE.2` | SWE.2 Design Software Architecture; SWC/RTE/VFB | `ARCH-SRS-002` | `ITP-SRS-SWE2-001` | Four-SWC ASIL-D partitioning, dual-core monitoring, AUTOSAR CP layers | **Status**: Approved *(target)* |
| `SWE.3` | SWE.3 Detail Software Design (repository convention) | `MOD-SRS-003` | `UTP-SRS-SWE3-001` | Runnables, crash phase state machine, debounce, dual-inverted safety storage | **Status**: Approved *(target)* |
| `SWE.4` | SWE.3 construction + SWE.4 Verify Software Units | `MOD-SRS-CODE-004` | `UTP-SRS-SWE4-001` | MISRA C:2025 / CERT C, static allocation, guarded firing gate | **Status**: Approved *(target)* |

### 4.1 Status Gates and `Implements`-Directive Trace

- `DOM-SRS-001`: **Status**: Approved *(target)*; paired `ATP-SRS-DOM-001`; **Implements**: `REQ-CH-SAF-003`, `REQ-CH-DIA-004`.
- `REQ-SRS-SYS1-001`: **Status**: Approved *(target)*; paired `ATP-SRS-SYS1-001`; **Implements**: `DOM-SRS-001`.
- `HAZ-SRS-001`: **Status**: Approved *(target)*; paired `STP-SRS-HAZ-001`; **Implements**: `REQ-SRS-SYS1-001`.
- `SYS-SRS-002`: **Status**: Approved *(target)*; paired `STP-SRS-SYS2-001`; **Implements**: `HAZ-SRS-001`, `REQ-SRS-SYS1-001`.
- `HWE-SRS-001`: **Status**: Approved *(target)*; paired `STP-SRS-HWE-001`; **Implements**: `SYS-SRS-002`.
- `REQ-SRS-SWE1-001`: **Status**: Approved *(target)*; paired `ITP-SRS-SWE1-001`; **Implements**: `SYS-SRS-002`, `HWE-SRS-001`.
- `ARCH-SRS-002`: **Status**: Approved *(target)*; paired `ITP-SRS-SWE2-001`; **Implements**: `REQ-SRS-SWE1-001`.
- `MOD-SRS-003`: **Status**: Approved *(target)*; paired `UTP-SRS-SWE3-001`, `UTP-SRS-SAFING-001`, `UTP-SRS-SQUIB-001`; **Implements**: `ARCH-SRS-002`.
- `MOD-SRS-CODE-004`: **Status**: Approved *(target)*; paired `UTP-SRS-SWE4-001`; **Implements**: `MOD-SRS-003`.

### 4.2 Paired Test Plan Matrix and `Implements`-Directive Guard

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-SRS-001`..`ATP-SRS-005` | `DOM-SRS-001`, `REQ-SRS-SYS1-001` | `REQ-SRS-FUN-*`, `REQ-SRS-PERF-*`, `REQ-SRS-SAF-001` | `**Status**: Approved` on `SYS.1` | Sled/barrier timing, EDR accuracy +/-2 ms 1 ms, HV isolation and temperature matrix pass |
| System | `STP-SRS-001`..`STP-SRS-009` | `HAZ-SRS-001`, `SYS-SRS-002`, `HWE-SRS-001` | `HAZ-SRS-001`, `SYS-SRS-002`, `HWE-SRS-001` | `**Status**: Approved` on `HWE` | Bit-flip, battery-cut, EMC, supply and partitioning fault injection pass |
| Integration | `ITP-SRS-001`..`ITP-SRS-008` | `REQ-SRS-SWE1-001`, `ARCH-SRS-002` | `REQ-SRS-SWE1-001`, `ARCH-SRS-002` | `**Status**: Approved` on `SWE.2` | PSI5, E2E P05 + SecOC, UDS/DoIP, pyro lockout and HV interface pass |
| Unit | `UTP-SRS-001`..`UTP-SRS-004` | `MOD-SRS-003`, `MOD-SRS-CODE-004` | `MOD-SRS-003`, `MOD-SRS-CODE-004` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, MC/DC on firing guards *(assumption: 100 % ASIL-D)* |

```mermaid
flowchart LR
  DOM["DOM SRS 001"] -->|"Implements"| S1["SYS 1 REQ SRS SYS1 001"]
  S1 -->|"Implements"| HAZ["HAZ HAZ SRS 001"]
  HAZ -->|"Implements"| S2["SYS 2 SYS SRS 002"]
  S2 -->|"Implements"| HW["HWE HWE SRS 001"]
  HW -->|"Implements"| SW1["SWE 1 REQ SRS SWE1 001"]
  SW1 -->|"Implements"| SW2["SWE 2 ARCH SRS 002"]
  SW2 -->|"Implements"| SW3["SWE 3 MOD SRS 003"]
  SW3 -->|"Implements"| SW4["SWE 4 MOD SRS CODE 004"]
  ATP["ATP SRS 002"] -.->|"Verifies"| S1
  STP["STP SRS 002"] -.->|"Verifies"| S2
  ITP["ITP SRS 002"] -.->|"Verifies"| SW2
  UTP["UTP SRS 001"] -.->|"Verifies"| SW4
```

### 4.3 Functional / Safety / Interface Chains

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-SRS-001` | Vehicle shall detect, discriminate, fire and record deployable crashes per 49 CFR 563.5/563.8 | `REQ-CH-SAF-003`, `REQ-SRS-FUN-001` | `ATP-SRS-001`, `ATP-SRS-002` |
| `SYS.2` | `SYS2-SRS-001` | Allocate acceleration acquisition to `ACC`, discrimination to `CRASH`, AND gate to `SAFING` and firing supervision to `SQUIB` | `REQ-CH-SAF-003` | `STP-SRS-SYS2-001` |
| `SWE.1` | `SWE1-SRS-001` | SSR: time zero definition, delta-V integration 0–250 ms at 100 Hz, dual-inverted fire enable, EDR lock | `REQ-SRS-FUN-001`, `REQ-SRS-FUN-004` | `ITP-SRS-SWE1-001` |
| `SWE.3` | `SWE3-SRS-001` | Implement crash discriminator state machine, safing debounce, dual-inverted storage and bounded PSI5 frame parser | `SF-CH-003`, `MOD-CH-001` | `UTP-SRS-SAFING-001` |
| `SWE.4` | `SWE4-SRS-001` | Saturated fixed-point integration, static arrays, guarded squib FET enable | `REQ-SRS-SAF-003` | `UTP-SRS-SWE4-001` |

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `SYS1-SRS-SAF-001` | `SG-CH-03` prevent unintended deployment; `SG-CH-04` prevent missed deployment | ASIL-D / 10–15 ms sensing *(sourced `[R28]`)* | `REQ-CH-SAF-003`, `HAZ-CH-001` | `ATP-SRS-SYS1-001`, `STP-SRS-HAZ-001` |
| `SYS.2` | `SYS2-SRS-SAF-001` | TSR: dual-µC AND gate, independent safing sensor, dual isolated 18 V rails, 100–200 ms capacitor reserve | ASIL-D / 10–15 ms *(sourced)* | `REQ-SRS-SAF-001`, `REQ-SRS-SAF-002` | `STP-SRS-002`, `STP-SRS-003` |
| `SWE.1` | `SWE1-SRS-SAF-001` | SSR: safe-state loop disable on squib/capacitor/PSI5 fault, external crash message cannot alone fire squib | ASIL-D / 10 ms *(illustrative)* | `REQ-SRS-SAF-003`, `REQ-SRS-IF-004` | `ITP-SRS-003` |
| `SWE.3` | `SWE3-SRS-SAF-001` | Dual-inverted `fire_enable`/`fire_enable_inv`, independent safety-µC cross-check, Dem and red lamp | ASIL-D / 10 ms *(illustrative)* | `SF-CH-003` | `UTP-SRS-SAFING-001` |
| `SWE.4` | `SWE4-SRS-SAF-001` | Guarded firing only when `(fire_enable == 0xA55A) && (fire_enable_inv == 0x5AA5) && SAFING_OK && DUAL_AGREE` | ASIL-D | `REQ-SRS-SAF-003` | `UTP-SRS-SWE4-001` |

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture across two physically distinct microcontrollers: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (PSI5 driver, internal accelerometer ADC, squib/capacitor driver) -> MCAL. Four ASIL-D SWCs derive directly from the D2 ancestor names, with `SWC-CH-SRS-SAFING` hosted on the independent safety microcontroller.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    ACC["SWC CH SRS ACC internal and PSI5 acceleration"]
    CRASH["SWC CH SRS CRASH time zero delta V discrimination EDR"]
    SAFING["SWC CH SRS SAFING independent safety MCU AND gate"]
    SQUIB["SWC CH SRS SQUIB squib loop and capacitor supervision"]
  end
  subgraph RTE["RTE and VFB cross MCU guarded channel"]
    E2E["E2E Transformer P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and dual core cross check"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM EDR lock and signed calibration"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    PSI5D["PSI5 v2.3 transceiver driver"]
    ACCD["Internal accelerometer ADC"]
    SQDRV["Squib driver and safing FET with current sense"]
    CAPD["Capacitor charge and ESR monitor"]
    CANFD["CAN FD driver"]
  end
  ACC <--> VFB
  CRASH <--> VFB
  SAFING <--> VFB
  SQUIB <--> VFB
  ACC -->|"acceleration and time zero"| CRASH
  CRASH -->|"fire decision A"| SAFING
  SAFING -->|"AND gated fire enable"| SQUIB
  SQUIB -->|"loop health"| SAFING
  VFB <--> E2E
  E2E <--> SECOC
  PSI5D --> ACC
  ACCD --> ACC
  SQDRV <--> SQUIB
  CAPD <--> SQUIB
  CANFD <--> SECOC
  DEM <--> CRASH
  DCM <--> CRASH
  NVM <--> CRASH
  WDG --> SAFING
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-SRS-ACC` | Internal accelerometer and PSI5 satellite frame acquisition, saturation and timestamping | `SWC-CH-SRS-ACC` | ASIL-D | `Task_Acc` 2 ms (1 µs timestamp) | 0.7 ms |
| `SWC-CH-SRS-CRASH` | 49 CFR 563.5 time zero, delta-V integration, crash discrimination, EDR record and HV-disconnect request | `SWC-CH-SRS-CRASH` | ASIL-D | `Task_Crash` 5 ms + wake-up monitor 10 ms | 1.3 ms |
| `SWC-CH-SRS-SAFING` | Independent safety-microcontroller safing sensor gate, dual-µC AND agreement and dual-inverted fire enable | `SWC-CH-SRS-SAFING` | ASIL-D | `Task_Safing` 2 ms on safety µC | 0.6 ms |
| `SWC-CH-SRS-SQUIB` | Squib resistance supervision, capacitor charge/ESR diagnostics, guarded firing FET drive and pyro lockout | `SWC-CH-SRS-SQUIB` | ASIL-D | `Task_Squib` 5 ms + event firing | 0.8 ms |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-CH-SRS-ACC` — Acceleration Acquisition and PSI5 Satellite Interface

**Purpose:** sample internal longitudinal, lateral and vertical accelerometers and decode PSI5 v2.3 satellite frames (125 kbps nominal, Manchester current modulation, 8–24 data bits with parity or 3-bit CRC, 1 µs MCU timestamp), flagging stale, corrupted or saturated channels.

```mermaid
flowchart LR
  INT["Internal accel ADC"] --> TS["1 us timestamp and saturation guard"]
  SAT["PSI5 two wire satellite frames"] --> DEC["Manchester decode parity or 3 bit CRC"]
  DEC --> TS
  TS --> PLAUS["Internal vs satellite plausibility"]
  PLAUS --> OUT["Port CH_SRS_Accel_1..4 and CH_SRS_AccState"]
```

```mermaid
flowchart TD
  START["2 ms acquisition runnable"] --> CRC{"PSI5 parity or 3 bit CRC valid"}
  CRC -->|"NO"| DROP["Discard frame and increment CRC error counter"]
  CRC -->|"YES"| SAT{"Saturation or timestamp staleness"}
  SAT -->|"YES"| DROP
  SAT -->|"NO"| PLAUS{"Internal and satellite acceleration plausible"}
  PLAUS -->|"NO"| DEG["Mark channel degraded"]
  PLAUS -->|"YES"| OK["Publish time stamped acceleration"]
  DROP --> DB{"Errors exceed debounce"}
  DB -->|"YES"| DEG
  DB -->|"NO"| START
  DEG --> OUT["Publish acc state to CRASH and SAFING"]
  OK --> OUT
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | Internal accel ADC, PSI5 satellite frames | g / m/s², 125 kbps Manchester | Parity or 3-bit CRC + timestamp staleness | 2 ms *(illustrative)* |
| Out | `CH_SRS_Accel_1..4`, `CH_SRS_AccState`, `CH_SRS_TimeStamp` | m/s², bitfield, µs | Internal ASIL-D VFB -> `CRASH` / `SAFING` | 2 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Acc` 2 ms *(illustrative)*, WCET 0.7 ms *(illustrative)*; calibration: PSI5 frame mapping, satellite placement gains, saturation limits, CRC error debounce; PSI5 physical parameters are sourced from `[R27]`.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| PSI5 CRC or parity loss | Frame check and timeout | Exclude satellite, reduce discrimination redundancy, warn | `B0050` *(illustrative)*, `0x19` |
| Internal accelerometer saturation or offset | Range and internal vs satellite cross-check | Disable affected axis deployment path, latch warning | `B0040` *(illustrative)* |

### 6.2 `SWC-CH-SRS-CRASH` — Time Zero, Delta-V and Crash Discrimination

**Purpose:** establish `time zero` per 49 CFR 563.5, integrate longitudinal and optional lateral delta-V at 100 samples/s over 0–250 ms (or 0 to End-of-Event + 30 ms, whichever is shorter), run frontal/side/rollover discriminators and occupant/occupancy classification, produce fire decision A for the safety µC, and write the locked EDR record.

```mermaid
flowchart LR
  ACC["Time stamped accel and satellite state"] --> T0["Time zero detection 0.8 km/h in 20 ms or 5 ms lateral"]
  T0 --> DV["Delta V integration 100 Hz 0 to 250 ms"]
  OCC["Occupancy belt and seat status"] --> DISC["Frontal side rollover discriminators"]
  DV --> DISC
  DISC --> DEC_A["Fire decision A to SAFING"]
  DISC --> EDR["Lock EDR deployment time 0 to 250 ms +/-2 ms 1 ms"]
  DISC --> HV["E2E P05 HV disconnect and crash status"]
```

```mermaid
flowchart TD
  MON["5 ms crash runnable or wake up"] --> T0{"49 CFR 563.5 time zero"}
  T0 -->|"NO"| MON
  T0 -->|"YES"| TRIG{"Trigger threshold 8 km/h in 150 ms or deployment"}
  TRIG -->|"NO"| NONDEP["Record non deploy event if criteria met and unlock"]
  TRIG -->|"YES"| CLASS{"Frontal side or rollover deployable"}
  CLASS -->|"NO"| NONDEP
  CLASS -->|"YES"| SAFE{"Safing sensor and safety MCU agree"}
  SAFE -->|"NO"| NONDEP
  SAFE -->|"YES"| FIRE["Stage 1 and optional nth stage or pretensioner fire decision"]
  FIRE --> EDR["Lock EDR record and pyro diagnostic lockout"]
  EDR --> HV["HV disconnect request and crash broadcast"]
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_SRS_Accel_1..4`, `CH_SRS_AccState`, occupancy/belt status | m/s², bitfield | Internal ASIL-D VFB | 2–5 ms *(illustrative)* |
| Out | `CH_SRS_FireDec_A`, `CH_CRASH_Pulse` | bool, m/s² | Internal guarded cross-µC channel | 5 ms *(illustrative)* |
| Out | `CH_SRS_FireCmd`, `CH_SRS_CrashConfirmed`, `CH_SRS_HVDisconnectReq`, EDR record | bool, bool, bool, NvM | E2E P05 + SecOC for external PDUs; NvM lock | Event |

**Scheduling & calibration:** `Task_Crash` 5 ms *(illustrative)* plus `OFF` wake-up monitor 10 ms *(illustrative)*, WCET 1.3 ms *(illustrative)*; calibration: 49 CFR 563.5 time-zero and trigger thresholds *(sourced)*, frontal/side/rollover discriminator curves *(OEM confidential)*, stage firing windows, EDR 1 ms timestamp scaling *(sourced)*.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Time-zero or EDR timestamp drift | 1 ms calibration self-test and cross-µC timer compare | Inhibit deployment on affected path, latch warning | `B1342`, `ATP-SRS-002` |
| Crash discriminator plausibility fault | Dual-µC discriminator cross-check | Inhibit firing, retain non-pyro post-crash broadcasts | `B0001`–`B0050` *(illustrative)* |

### 6.3 `SWC-CH-SRS-SAFING` — Independent Safety Microcontroller AND Gate

**Purpose:** run on the independent safety microcontroller, evaluate the hardware safing sensor and fire decision B, cross-check `CRASH` fire decision A and dual-inverted enable storage, and release an AND-gated fire enable only when both controllers and the safing sensor agree.

```mermaid
flowchart LR
  SAF["Independent safing sensor"] --> AND["Dual MCU AND gate"]
  DEC_A["Fire decision A main MCU"] --> AND
  DEC_B["Fire decision B safety MCU"] --> AND
  INV["Dual inverted fire enable storage"] --> AND
  WDG["Cross MCU watchdog and lockstep"] --> AND
  AND --> PASS["Guarded fire enable to SQUIB"]
  AND -->|"Any gate fail"| DENY["No fire and loop disable"]
```

```mermaid
flowchart TD
  TOP["2 ms safety MCU runnable"] --> SAF{"Safing sensor confirmed"}
  SAF -->|"NO"| DENY["Clear fire_enable and fire_enable_inv"]
  SAF -->|"YES"| AGREE{"Decision A equals decision B"}
  AGREE -->|"NO"| DENY
  AGREE -->|"YES"| INV{"Dual inverted words valid"}
  INV -->|"NO"| DENY
  INV -->|"YES"| WDG{"Watchdog and supply OK"}
  WDG -->|"NO"| DENY
  WDG -->|"YES"| PASS["Write 0xA55A and 0x5AA5 and release safing FET gate"]
  DENY --> WARN["Dem event and airbag warning lamp"]
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | Safing sensor, `CH_SRS_FireDec_A`, `CH_SRS_FireDec_B`, `WdgM_Mode`, supply status | bool, enum | Independent hardware channel + cross-µC protocol | 2 ms *(illustrative)* |
| Out | `CH_SRS_FireEnable`, `CH_SRS_FireEnableInv`, `CH_SRS_FireGateOk` | 0xA55A / 0x5AA5, bool | Dual-inverted storage + hardware safing FET | 2 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Safing` 2 ms on safety µC *(illustrative)*, WCET 0.6 ms *(illustrative)*; safing threshold and debounce *(OEM confidential)*; no external bus message may assert `CH_SRS_FireEnable`.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Safing sensor fault or dual-µC disagreement | Cross-µC comparator and safing diagnostics | Block all firing loops, red airbag warning | `B0050`, `B1342` |
| Single-bit upset in enable word | Dual-inverted pattern and hardware safing FET | Clear both words, no firing, Dem event | `B1342`, `UTP-SRS-SAFING-001` |

### 6.4 `SWC-CH-SRS-SQUIB` — Squib Loop and Capacitor Supervision

**Purpose:** supervise squib loop resistance and capacitor voltage/ESR, drive external safing FETs and squib outputs from the dual isolated **18 V** deployment rails only under AND-gated enable, and enforce pyro diagnostic lockout after a deployment event.

```mermaid
flowchart LR
  GATE["AND gated fire enable"] --> FET["Safing FET and squib driver"]
  CAP["Dual isolated capacitors nominal 18 V"] --> FET
  RES["Squib resistance and capacitor ADC"] --> SUP["Loop and capacitor supervision"]
  SUP --> DIAG["DTC freeze frame and airbag warning"]
  SUP --> LOCK["Pyro routine lockout"]
  FET --> PYRO["Airbag stages tensioners hood pyro"]
```

```mermaid
sequenceDiagram
  autonumber
  participant ACC as SWC CH SRS ACC
  participant CRASH as SWC CH SRS CRASH
  participant SAFING as SWC CH SRS SAFING
  participant SQUIB as SWC CH SRS SQUIB
  participant FET as Safing FET and squib driver
  participant PWR as ECU EN PWR
  participant EDR as ECU SY EDR
  ACC->>CRASH: Time stamped longitudinal and satellite acceleration
  CRASH->>CRASH: Time zero 0.8 km/h in 20 ms and delta V integration
  CRASH->>SAFING: Fire decision A
  SAFING->>SAFING: Safing sensor plus fire decision B plus dual inverted words
  SAFING->>SQUIB: AND gated fire enable
  SQUIB->>FET: Guarded stage 1 squib current pulse from capacitor
  FET-->>SQUIB: Squib current and resistance feedback
  CRASH->>PWR: E2E P05 HV disconnect request
  CRASH->>EDR: Locked deployment time 0 to 250 ms +/-2 ms 1 ms
  Note over ACC,EDR: Inject single bit upset into fire enable word
  SAFING->>SQUIB: Clear both enable words before FET gate
  SQUIB-->>EDR: No firing Dem event B1342 and warning lamp
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_SRS_FireEnable`, `CH_SRS_FireEnableInv`, `CH_SRS_FireGateOk` | 0xA55A / 0x5AA5, bool | Dual-inverted storage + hardware safing FET | 2 ms *(illustrative)* |
| In | Squib loop current/resistance, capacitor voltage/ESR | A, mΩ, V | ADC window and open/short supervision | 5 ms *(illustrative)* |
| Out | `CH_SRS_FireCmd`, `CH_SRS_SquibState`, `CH_SRS_CapState`, `CH_Dem_EventReq` | bool, bitfields, event | To `FET`, `CRASH`, Dem / cluster | Event / 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Squib` 5 ms *(illustrative)*, WCET 0.8 ms *(illustrative)*; capacitor charge test and squib resistance windows *(illustrative)*; nominal deployment voltage **18 V** and **100–200 ms** reserve are sourced `[R26]`.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Squib open or short | Resistance/current out of window | Disable affected loop, red airbag warning, freeze frame | `B0001`–`B0050` loop-specific *(illustrative)* |
| Capacitor charge or ESR failure | Voltage/ESR monitor | Disable affected deployment rail, warning lamp | `B0045`, `0x31` capacitor routine |
| Post-crash pyro diagnostic access | `EDR_LOCKED` flag | Reject `0x31`/`0x2E` until authenticated service reset | NRC `0x33` / `0x22`, `REQ-CH-DIA-004` |

---

## 7. Operating Modes and End-to-End Fault Injection

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARMED: Dual MCU self test capacitor charge and PSI5 healthy
  INIT --> DEGRADED: Self test failure
  ARMED --> MONITORING: 10 ms OFF or ON crash monitoring
  MONITORING --> TIME_ZERO: 49 CFR 563.5 time zero criteria met
  TIME_ZERO --> NON_DEPLOY: Trigger or safing criteria not met
  TIME_ZERO --> FIRE: Dual MCU AND gate and safing sensor agree
  FIRE --> POST_CRASH: EDR locked HV disconnect requested pyro locked
  MONITORING --> DEGRADED: Squib capacitor or PSI5 fault
  DEGRADED --> MONITORING: Fault cleared and diagnostic reset pass
  DEGRADED --> LOOP_DISABLED: Second independent fault
  LOOP_DISABLED --> SERVICE: Authenticated repair and ignition cycle
  POST_CRASH --> SERVICE: EDR retrieved and authenticated service reset
  SERVICE --> INIT: Ignition cycle
```

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant ACC as SWC CH SRS ACC
  participant CRASH as SWC CH SRS CRASH
  participant SAFING as SWC CH SRS SAFING
  participant SQUIB as SWC CH SRS SQUIB
  participant PWR as ECU EN PWR
  participant EDR as ECU SY EDR
  DRV->>ACC: Severe frontal barrier impact
  ACC->>CRASH: Time stamped acceleration and PSI5 frames
  CRASH->>CRASH: Time zero and delta V 0 to 250 ms
  CRASH->>SAFING: Fire decision A
  SAFING->>SQUIB: AND gated fire enable
  SQUIB->>SQUIB: Stage 1 squib fire from capacitor
  CRASH->>PWR: HV disconnect and service isolation request
  CRASH->>EDR: Locked deployment time record +/-2 ms 1 ms
  Note over ACC,EDR: Inject squib resistance out of range on stage 2 loop
  SQUIB->>CRASH: Loop fault after stage 1 deployment
  CRASH->>EDR: Append loop fault freeze frame
  Note over SAFING,SQUIB: Inject single bit upset in fire enable word pre crash
  SAFING->>SQUIB: Clear both enable words and block FET gate
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`SRS_SafingGate`):** ports `FireDecA`, `FireDecB`, `SafingSensor`, `E2EStatus`, `SupplyOk`, `CapState`; runnable `RE_SrsSafingGate_2ms`; internal data `uint16 fire_enable_word`, `uint16 fire_enable_inv_word`, `uint16 dem_bitmask`; return codes `SRS_OK (0)`, `SRS_NOT_OK (1)`, `SRS_BLOCKED (2)`; error handling = clear both enable words, block safing FET gate, report Dem event.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, dual-inverted firing storage and explicit initialisation:

```c
#include "Dem.h"
#include "Srs_Types.h"

#define SRS_FIRE_MAGIC      (0xA55AU)
#define SRS_FIRE_INVERSE    (0x5AA5U)
#define SRS_OK              (0U)
#define SRS_NOT_OK          (1U)
#define SRS_BLOCKED         (2U)

static uint16 Srs_FireEnableWord;
static uint16 Srs_FireEnableInvWord;

static void Srs_ClearFireEnable(void)
{
    Srs_FireEnableWord = 0U;
    Srs_FireEnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Srs_SafingGate_2ms(uint8 dec_a,
                         uint8 dec_b,
                         uint8 safing_sensor,
                         uint8 cap_state,
                         uint16 supply_status)
{
    if ((supply_status != SRS_SUPPLY_OK) || (cap_state != SRS_CAP_OK)) {
        Srs_ClearFireEnable();
        Dem_ReportErrorStatus(DEM_EVENT_SRS_SUPPLY, DEM_EVENT_STATUS_FAILED);
        return SRS_BLOCKED;
    }
    if ((dec_a == 0U) && (dec_b == 0U) && (safing_sensor == 0U)) {
        Srs_ClearFireEnable();
        return SRS_OK;
    }
    if ((dec_a == 1U) && (dec_b == 1U) && (safing_sensor == 1U) &&
        (Srs_FireEnableWord != SRS_FIRE_MAGIC) &&
        (Srs_FireEnableInvWord != SRS_FIRE_INVERSE)) {
        Srs_FireEnableWord = SRS_FIRE_MAGIC;
        Srs_FireEnableInvWord = SRS_FIRE_INVERSE;
        Dem_ReportErrorStatus(DEM_EVENT_SRS_FIRE, DEM_EVENT_STATUS_PASSED);
        return SRS_OK;
    }
    Srs_ClearFireEnable();
    Dem_ReportErrorStatus(DEM_EVENT_SRS_SAFING, DEM_EVENT_STATUS_FAILED);
    return SRS_NOT_OK;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **EDR timing is a hard public-law requirement, not a calibration preference.** 49 CFR 563.5 defines `time zero` (0.8 km/h in 20 ms longitudinal, 5 ms lateral, or irreversible restraint deployment), `trigger threshold` (8 km/h in 150 ms), `deployment time` and `End of Event Time`; 49 CFR 563.7 requires longitudinal delta-V at 100 samples/s from 0–250 ms or 0 to End-of-Event + 30 ms, whichever is shorter; 49 CFR 563.8 Table III requires 0–250 ms, +/-2 ms accuracy and 1 ms resolution for deployment times; 49 CFR 563.9 forbids overwriting deployment-event memory ([eCFR 49 CFR 563.5](https://www.ecfr.gov/current/title-49/section-563.5), [563.7](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.7), [563.8](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.8), [563.9](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.9), accessed 2026-12-26). This closes D2 gap `G14`.
- **Production ACU is a dual-µC safety island, not a ZCU pyro partition.** Internal + PSI5 satellite accelerometers, independent safing sensor, dual isolated 18 V rails, 100–200 ms capacitor reserve and AND-gated dual-µC firing decision are the production pattern ([D2 web evidence §1.5 `[R26]`/`[R27]`](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26; D2 gaps `G4`, `G7`). ISO 26262-9:2018 Clause 6 and ISO 26262-6:2018 7.4.9 require full FFI and MPU-equivalent evidence before any ZCU-hosted pyro claim ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26).
- **UN R100 post-crash HV disconnect is a cross-domain interface, not an ACU-internal function.** `ECU-CH-SRS` emits an E2E + SecOC crash-confirmed request to `ECU-EN-PWR` and D1 HV safety for post-crash de-energisation and service isolation; brake and steering availability after HV loss must be verified (D2 gap `G12`; [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26). The 10 ms-crash-request timing is *(assumption)* pending OEM crash-energy and contactor characterisation.
- **PSI5 is a two-wire current-modulated link, not a differential voltage bus.** 125 kbps nominal (189 kbps optional), 8–24 data bits + parity or 3-bit CRC, ~50 mA quiescent, +20 mA data sink and 1 µs MCU timestamp ([PSI5 overview](https://www.psi5.org/overview), accessed 2026-12-26); exact satellite placement and discriminator curves remain OEM confidential.
- **10^-8 /h unintended-deployment target is a published two-µC result.** Single-µC variants failed the same probabilistic model-checking criterion in the cited study; ASIL-D hardware reference targets require FMEDA and DFA evidence at item level.

## References

1. US eCFR 49 CFR 563.5 — Event Data Recorders, Definitions (`time zero`, `deployment time`, `trigger threshold`, `End of Event Time`, delta-V sampling) — [ecfr.gov](https://www.ecfr.gov/current/title-49/section-563.5) — accessed 2026-12-26.
2. US eCFR 49 CFR 563.7 — Data elements (0–250 ms or End-of-Event + 30 ms, 100 samples/s) — [ecfr.gov](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.7) — accessed 2026-12-26.
3. US eCFR 49 CFR 563.8 — Data format (0–250 ms, +/-2 ms accuracy, 1 ms resolution for deployment times) — [ecfr.gov](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.8) — accessed 2026-12-26.
4. US eCFR 49 CFR 563.9 — Data capture (deployment-event memory lock) — [ecfr.gov](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.9) — accessed 2026-12-26.
5. UN Regulation No. 100 Rev.3 — Electric powertrain safety, post-crash electrical safety and HV isolation interaction — [unece.org R0100r3e.pdf](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) — accessed 2026-12-26.
6. PSI5 — Peripheral Sensor Interface 5 overview and data link layer (125/189 kbps, two-wire current modulation, parity / 3-bit CRC) — [psi5.org/overview](https://www.psi5.org/overview) — accessed 2026-12-26.
7. NASA Advanced Air Bag Technology Assessment (10–15 ms sensing, 2–3 ms inflator, ~30 ms bag inflation) — [ntrs.nasa.gov](https://ntrs.nasa.gov/api/citations/19990018952/downloads/19990018952.pdf); PMC Evaluation of Advanced Air Bag Deployment Algorithm Performance using EDRs — [pmc.ncbi.nlm.nih.gov](https://pmc.ncbi.nlm.nih.gov/articles/PMC3256779) — accessed 2026-12-26.
8. ISO 26262-5:2018 — [iso.org](https://www.iso.org/standard/68387.html); ISO 26262-9:2018 Clause 6 and Table 1 — [iso.org](https://www.iso.org/standard/68391.html); ISO/SAE 21434:2021 — [iso.org](https://www.iso.org/standard/70918.html) — accessed 2026-12-26.
9. AUTOSAR FO R24-11 E2E Protocol Specification — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); UN R155 / UN R156 — [unece.org vehicle regulations](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
10. Repository baselines and D2 evidence — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, safety goals `SG-CH-03/04`, crash discriminator curves, safing thresholds, occupancy classification and per-goal FTTI are confidential: ASIL-D allocations, 10 ms `OFF` monitor and 2 ms safety-µC cycle are *(illustrative)* / *(assumption)* pending sled and crash sign-off.
- All DTC hex families (`B0001`–`B0050`, `B0040`, `B0045`, `B0050`, `B1342`), E2E Data IDs, SecOC freshness, squib resistance windows, capacitor ESR limits and HV-disconnect request timing are *(illustrative)* / *(assumption)*.
- `ECU-CH-CRASH` satellite interfaces and `ECU-CH-PED-PROT` hood-pyro channels must be formally reparented to the ACU boundary (D2 `G7`) with EDR deployment-time coverage (D2 `G14`) and post-crash HV isolation proof across `ECU-EN-PWR` / D1 (D2 `G12`).

