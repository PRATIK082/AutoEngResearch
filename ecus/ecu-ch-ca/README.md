# ECU-CH-CA ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ca.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ca.md).

# ECU-CH-CA — Collision Avoidance ECU: Deep Per-ECU V-Model Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D2 Chassis, Braking & Dynamics  
**Canonical ID:** `ECU-CH-CA` — Collision Avoidance ECU (input `USER-18`) · **Domain SWC ancestors:** `SWC-CH-CA-PRED`, `SWC-CH-CA-MRM`, `SWC-CH-CA-REQ`, `SWC-CH-CA-SOTIF`  
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA/TARA, SOTIF scenario sign-off and HIL/track acceptance *(assumption)*.  
**Baselines:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md) · [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) · [Diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md). Local-only tooling is referenced as plain-code `spec-kit` and `spec-kit-v-model` (no links).  
**Sourcing rule:** All numeric values not quoted from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*. Diagram labels are quoted ASCII; only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` are used.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-CA` is the collision-avoidance prediction and minimum-risk-manoeuvre (MRM) supervision function hosted on `HPC-ADAS` with an independent ASIL-D safety evaluator on the adjacent `SAFETY-ISLAND` (`ECU-AD-CA` redundant channel in the master catalogue). It fuses perception object tracks, ego motion and map/ODD state; predicts time-to-collision and conflict trajectories; computes an AEB deceleration request (`CA_AEB_DecelReq`, m/s²) and, where permitted, an MRM steering/path request (`CA_MRM_SteerReq`, deg); and publishes them **only through the `ECU-CH-VDC` plausibility and authority gate** to `ECU-CH-BBW` / `ECU-CH-ESC` / `ECU-CH-EPS`. It never commands calipers or steering actuators directly (`REQ-CH-FUN-004`). Regulatory and safety baselines are **ISO 21448:2022 (SOTIF)** for hazardous behaviour without E/E faults ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26), **UN R152** AEB performance, and **UN R13-H Annex 9 Part A / FMVSS 126 S5.1.3** on the actuator side ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), [eCFR 49 CFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26).

**FFI / ASIL decomposition caveat (D2 gap `G8`):** Adaptive Platform compute on `HPC-ADAS` is an SEooC; ISO 26262-6:2018 7.4.8 and ISO 26262-9:2018 Clause 6 / Table 1 constrain mixed-ASIL software and decomposition. A QM/D or `C(D)` prediction pipeline on the HPC plus an independent safety evaluator on the `SAFETY-ISLAND` may claim `C(D)+A(D)`, `B(D)+B(D)` or `D(D)+QM(D)` **only with proven independence and dependent-failure analysis**; otherwise the full original ASIL D is inherited by both elements. AUTOSAR E2E is **detection-only** and its Profile 4/5 assumptions cover periodic or semi-periodic traffic; event-triggered DDS alone is insufficient for the safety channel — periodic E2E P04 frames plus consumer timeout and MaxDeltaCounter are mandatory ([AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26).

**Working concept in one sentence:** fuse perception and ODD -> predict conflict and assess SOTIF confidence -> compute bounded AEB/MRM request on the safety evaluator -> publish periodic E2E P04 + SecOC frames through `ECU-CH-VDC` authority gate -> cancel on ODD/confidence loss or timeout while never removing driver braking.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-CA` — Collision Avoidance ECU | Master catalogue §3 `USER-18` |
| Host | `HPC-ADAS` — ADAS SoC + physically separate `SAFETY-ISLAND` safety evaluator; `ECU-AD-CA` is the redundant safety channel | Master catalogue §3; D2 `G3`, `G4`, `G8` |
| SoC class | ADAS SoC (NPU/DSP for prediction) plus lockstep safety MCU with HSM and CAN FD / 100/1000BASE-T1 interfaces *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR Adaptive Platform R24-11 (`ara::com` DDS / SOME/IP, `ara::log`, `ara::iam`, gPTP) for planning + AUTOSAR CP R24-11 on safety island (E2E P04 + SecOC, Dem/Dcm/FiM/NvM/WdgM/Csm), MACsec on Ethernet safety status | Protocol §2; [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26 |
| Safety target | `SG-CH-02` prevent unintended yaw torque / unintended deceleration; `SG-CH-06`: avoid or mitigate collision within ODD without false-positive hazardous braking *(OEM HARA / SOTIF pending)*; ASIL-D + ISO 21448:2022; hardware reference targets PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % on the island | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26; `REQ-CH-SAF-004` |
| FTTI / cycle | 50 ms prediction / MRM cycle *(illustrative — D2 §6)*; <= 100 ms *(illustrative)* heartbeat loss cancels ADAS intervention (`REQ-CH-IF-004`); end-to-end perception-to-brake FTTI 100–150 ms *(illustrative, HARA pending)* | `REQ-CH-PERF-003`, `REQ-CH-IF-004`, D2 `G11` |
| Power envelope | HPC redundant power domains with independent safety-island rail from `PWR-LV-CRITICAL`; one eFuse trip shall not remove both prediction and safety evaluation; safe-state output defaults to request cancellation | `REQ-CH-ENV-003`, `REQ-CH-SEC-003` |
| Thermal envelope | -40 to +125 C junction-grade safety MCU *(assumption)*; ADAS SoC thermal derate reduces ODD rather than issuing unvalidated requests *(assumption)* | `REQ-CH-ENV-004` |
| Compute / memory budget | ADAS SoC budget owned by `HPC-ADAS`; safety island 20–35 % CPU at 10–20 ms guard task, 2–4 MB Flash, 256–512 KB RAM *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): AEB deceleration coordinated with regen-to-friction blend through `ECU-CH-VDC`; `VAR-PSUV-001` (premium SDV/ADS): full MRM and SOTIF ODD supervision with `ECU-AD-CA` independent channel; `VAR-CVAN-001` (commercial van): UN R13 Annex 21 directional/roll-over stability envelope on actuator side *(assumption)* | `REQ-CH-VAR-001..004`; D2 §6 |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-CA` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-silent actuator loop | Safety evaluator **PASS**; HPC prediction delegated | Independent ASIL-D safety evaluator lives on `SAFETY-ISLAND`, never on zonal QM compute |
| `G2` | Regional I/O, high channel count, local power switching | Not primary | Physical actuator I/O stays on `SAFETY-ISLAND` brake/steering ECUs |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | **PASS — binding** | Prediction, ODD and MRM planning on `HPC-ADAS`; final actuation gate in D2 `ECU-CH-VDC` |
| `G4` | Safety redundancy / variant portability | **PASS — binding** | `ECU-AD-CA` redundant channel, independent rail/clock and periodic E2E P04 + SecOC channel |
| `G5` | Certified legacy algorithm reuse | Conditional | Reuse certified prediction library only with signed ODD binding and SOTIF scenario evidence |

```mermaid
flowchart TD
  START["Candidate function collision avoidance prediction and MRM"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Assign safety evaluator to SAFETY ISLAND"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS prediction MRM planning"]
  ISLAND --> G4{"G4 independent safety channel and FFI"}
  ZCU --> G4
  HPC --> G4
  G4 -->|"YES"| RED["Add ECU AD CA independent rail clock E2E P04 SecOC"]
  G4 -->|"NO"| REJECT["Reject mixed ASIL claim inherit highest ASIL"]
  RED --> G5{"G5 certified prediction reuse"}
  REJECT --> G5
  G5 -->|"YES"| SIGNED["Signed ODD binding and SOTIF scenario evidence"]
  G5 -->|"NO"| GATE["VDC authority gate remains final actuation boundary"]
```

```mermaid
flowchart LR
  subgraph PER["Perception and ODD inputs"]
    SENS["ADAS sensors fusion objects and lanes"]
    EGO["Ego motion IMU wheel speed and GNSS"]
    ODD["Map ODD and weather confidence"]
    FALL["ADS fallback and driver monitoring status"]
  end
  subgraph HPC["HPC ADAS AUTOSAR AP and SAFETY ISLAND"]
    PRED["SWC CH CA PRED"]
    MRM["SWC CH CA MRM"]
    REQ["SWC CH CA REQ"]
    SOTIF["SWC CH CA SOTIF"]
    GUARD["Independent safety evaluator and E2E P04 SecOC"]
    DDS["ara com DDS SOME/IP planning"]
    CAN["CAN FD periodic safety channel"]
  end
  subgraph ACT["D2 authority gate and actuators"]
    VDC["ECU CH VDC plausibility and authority gate"]
    BBW["ECU CH BBW and ECU CH ESC"]
    EPS["ECU CH EPS"]
  end
  SENS --> PRED
  EGO --> PRED
  ODD --> SOTIF
  FALL --> MRM
  PRED <--> DDS
  MRM <--> DDS
  DDS --> SOTIF
  SOTIF --> GUARD
  GUARD --> REQ
  REQ -->|"Periodic E2E P04 plus SecOC"| CAN
  CAN -->|"CA_AEB_DecelReq and CA_MRM_SteerReq"| VDC
  VDC --> BBW
  VDC --> EPS
  VDC -->|"Execution status and abort"| GUARD
```

```mermaid
flowchart LR
  subgraph AP["HPC ADAS QM or C(D) planning partition"]
    PLAN["Prediction and trajectory planning"]
    CONF["Perception confidence and ODD monitor"]
  end
  subgraph ISLAND["SAFETY ISLAND independent ASIL D partition"]
    EVAL["Independent safety evaluator"]
    GATE["Dual inverted request enable and periodic E2E P04 SecOC"]
    WDG["Cross partition watchdog and FFI monitor"]
  end
  subgraph D2["D2 final authority"]
    VDC["ECU CH VDC arbiter"]
    BRAKE["ECU CH BBW and ESC"]
    STEER["ECU CH EPS"]
  end
  PLAN -->|"Bounded request and confidence vector"| EVAL
  CONF -->|"ODD status"| EVAL
  WDG --> EVAL
  EVAL --> GATE
  GATE -->|"Periodic protected frames consumer timeout"| VDC
  VDC --> BRAKE
  VDC --> STEER
  EVAL -->|"Cancel on ODD or confidence loss"| GATE
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-CA-001` | AEB deceleration request for imminent rear-end collision | `ECU-CH-CA` / ADS | ODD valid, TTC below threshold, high-confidence obstacle track | `PRED` -> `SOTIF` confidence gate -> `REQ` publishes `CA_AEB_DecelReq` via E2E P04 + SecOC -> `ECU-CH-VDC` gate -> `BBW`/`ESC` | ASIL-D + SOTIF | `UC-CH-005`, `REQ-CH-FUN-004`, `ECU-CH-CA`, `ECU-CH-VDC` |
| `UC-CA-002` | MRM lateral path request on ADS fallback | ADS / `ECU-AD-CA` | ADS degradation or driver unresponsive, safe lateral space confirmed within ODD | `MRM` computes bounded steering request -> independent safety evaluator -> `VDC` gate -> `EPS`; abort if confidence drops | ASIL-D + SOTIF | `UC-CH-005`, `REQ-CH-VAR-002`, `ECU-CH-CA`, `ECU-CH-EPS` |
| `UC-CA-003` | False-positive obstacle / low-confidence curve cancellation | Road / perception | Low-confidence perception, split-mu, non-road object in a curve (SOTIF trigger) | `SOTIF` triggers ODD restriction or cancellation; driver braking never removed; residual-risk scenario logged | ASIL-D + SOTIF | `UC-CH-005`, `REQ-CH-SAF-004`, `ECU-CH-CA` |
| `UC-CA-004` | Concurrent AEB and ESC stability authority | Driver + road | AEB braking on low-mu corner | `ECU-CH-VDC` preserves ABS slip ceiling and ESC yaw moment; `CA` request clipped or cancelled, never direct to calipers | ASIL-D | `UC-CH-001`, `UC-CH-005`, `ECU-CH-CA`, `ECU-CH-VDC` |
| `UC-CA-005` | Authenticated diagnostics, ODD calibration and OTA gating | Workshop / OTA backend | DoIP UDS session with `0x27`/`0x29` auth; campaign while MRM inactive | `0x19` DTC/confidence DID, `0x2E` signed ODD coding, `0x31` safety-evaluator self-test; OTA blocked while AEB/MRM active | ASIL-D / SEC | `UC-CH-012`, `REQ-CH-SEC-003`, `ECU-CH-CA` |

```mermaid
flowchart TD
  IN["Perception objects ego motion map ODD and confidence"] --> ODD{"ODD valid and confidence sufficient"}
  ODD -->|"NO"| CANCEL["Cancel AEB MRM and preserve driver braking"]
  ODD -->|"YES"| TTC{"Collision or ADS fallback criterion met"}
  TTC -->|"NO"| MON["Monitor only"]
  TTC -->|"YES"| PRED["Compute bounded decel and or lateral path request"]
  PRED --> EVAL{"Independent safety evaluator agrees"}
  EVAL -->|"NO"| CANCEL
  EVAL -->|"YES"| PUB["Publish periodic E2E P04 and SecOC request"]
  PUB --> GATE{"VDC plausibility and authority gate pass"}
  GATE -->|"YES"| EXEC["BBW ESC and EPS execute within stability envelope"]
  GATE -->|"NO"| CANCEL
  EXEC --> FB["Execution feedback and SOTIF scenario log"]
  FB --> ODD
```

---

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

## 4. V-Model Chain with Paired ATP / STP / ITP / UTP

Pairing rule: every `REQ-CA-*` has an `ATP-CA-*` acceptance criterion at SYS.1; every `SYS-CA-*` / `HAZ-CA-*` has an `STP-CA-*` system or fault-injection test; every `ARCH-CA-*` has an `ITP-CA-*` target-bus integration test; every `MOD-CA-*` has a `UTP-CA-*` unit test. All gates are *target* `**Status**: Approved` pending OEM HARA/TARA, SOTIF sign-off and HIL/track acceptance *(assumption)*. No `Implements` directive may skip from `DOM`/`SYS.1` directly to `MOD` without `SYS.2`/`SWE.1`/`SWE.2`.

| Level | ASPICE 4.1 / ISO 26262 work product | Development artifact ID | Paired test plan ID | Objective and pass gate | Status |
|---|---|---|---|---|---|
| `DOM` | SYS.1 extraction context; stakeholder requirements | `DOM-CA-001` | `ATP-CA-DOM-001` | UN R152 AEB, ISO 21448:2022 ODD and `REQ-CH-FUN-004` VDC authority boundary | **Status**: Approved *(target)* |
| `SYS.1` | SYS.1 Extract System Requirements; HARA | `REQ-CA-SYS1-001` | `ATP-CA-SYS1-001` | `SG-CH-02/06`, AEB/MRM envelope, 50 ms *(illustrative)* cycle, safe cancellation | **Status**: Approved *(target)* |
| `HAZ` | ISO 26262-3 HARA and ISO 21448:2022 SOTIF analysis | `HAZ-CA-001` | `STP-CA-HAZ-001` | Functional insufficiencies, triggering conditions, ASIL-D safety goals and FTTI *(assumption)* | **Status**: Approved *(target)* |
| `SYS.2` | SYS.2 Analyze / SYS.3 Allocate; TSR, FFI, safe state | `SYS-CA-002` | `STP-CA-SYS2-001` | HPC vs safety-island partition, FFI/DFA, decomposition constraint, periodic safety channel | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3 hardware safety mechanisms | `HWE-CA-001` | `STP-CA-HWE-001` | Lockstep safety MCU, HSM, independent rail/clock, UN R10 / LV 124 | **Status**: Approved *(target)* |
| `SWE.1` | SWE.1 Specify Software Requirements; SSR | `REQ-CA-SWE1-001` | `ITP-CA-SWE1-001` | SSR confidence/ODD gating, E2E P04 + SecOC, VDC authority acknowledgement | **Status**: Approved *(target)* |
| `SWE.2` | SWE.2 Design Software Architecture; SWC/RTE/VFB + AP services | `ARCH-CA-002` | `ITP-CA-SWE2-001` | Four-SWC partitioning across AP/CP, scheduling, port/service interfaces | **Status**: Approved *(target)* |
| `SWE.3` | SWE.3 Detail Software Design (repository convention) | `MOD-CA-003` | `UTP-CA-SWE3-001` | Runnables, prediction/MRM state machines, dual-inverted request enable | **Status**: Approved *(target)* |
| `SWE.4` | SWE.3 construction + SWE.4 Verify Software Units | `MOD-CA-CODE-004` | `UTP-CA-SWE4-001` | MISRA C:2025 / CERT C, static allocation, guarded publication | **Status**: Approved *(target)* |

### 4.1 Status Gates and `Implements`-Directive Trace

- `DOM-CA-001`: **Status**: Approved *(target)*; paired `ATP-CA-DOM-001`; **Implements**: `REQ-CH-FUN-004`, `REQ-CH-SAF-004`.
- `REQ-CA-SYS1-001`: **Status**: Approved *(target)*; paired `ATP-CA-SYS1-001`; **Implements**: `DOM-CA-001`.
- `HAZ-CA-001`: **Status**: Approved *(target)*; paired `STP-CA-HAZ-001`; **Implements**: `REQ-CA-SYS1-001`.
- `SYS-CA-002`: **Status**: Approved *(target)*; paired `STP-CA-SYS2-001`; **Implements**: `HAZ-CA-001`, `REQ-CA-SYS1-001`.
- `HWE-CA-001`: **Status**: Approved *(target)*; paired `STP-CA-HWE-001`; **Implements**: `SYS-CA-002`.
- `REQ-CA-SWE1-001`: **Status**: Approved *(target)*; paired `ITP-CA-SWE1-001`; **Implements**: `SYS-CA-002`, `HWE-CA-001`.
- `ARCH-CA-002`: **Status**: Approved *(target)*; paired `ITP-CA-SWE2-001`; **Implements**: `REQ-CA-SWE1-001`.
- `MOD-CA-003`: **Status**: Approved *(target)*; paired `UTP-CA-SWE3-001`, `UTP-CA-SOTIF-001`, `UTP-CA-REQ-001`; **Implements**: `ARCH-CA-002`.
- `MOD-CA-CODE-004`: **Status**: Approved *(target)*; paired `UTP-CA-SWE4-001`; **Implements**: `MOD-CA-003`.

### 4.2 Paired Test Plan Matrix and `Implements`-Directive Guard

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-CA-001`..`ATP-CA-007` | `DOM-CA-001`, `REQ-CA-SYS1-001` | `REQ-CA-FUN-*`, `REQ-CA-PERF-*`, `REQ-CA-SAF-001` | `**Status**: Approved` on `SYS.1` | UN R152 AEB and SOTIF scenario campaign pass with documented residual risk |
| System | `STP-CA-001`..`STP-CA-010` | `HAZ-CA-001`, `SYS-CA-002`, `HWE-CA-001` | `HAZ-CA-001`, `SYS-CA-002`, `HWE-CA-001` | `**Status**: Approved` on `HWE` | FFI/DFA, timing, false-positive, supply, EMC and fault injection pass |
| Integration | `ITP-CA-001`..`ITP-CA-008` | `REQ-CA-SWE1-001`, `ARCH-CA-002` | `REQ-CA-SWE1-001`, `ARCH-CA-002` | `**Status**: Approved` on `SWE.2` | DDS/SOME/IP + MACsec, periodic E2E P04 + SecOC, UDS/DoIP, VDC gate pass |
| Unit | `UTP-CA-001`..`UTP-CA-004` | `MOD-CA-003`, `MOD-CA-CODE-004` | `MOD-CA-003`, `MOD-CA-CODE-004` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, MC/DC on cancellation guards *(assumption: 100 % ASIL-D)* |

```mermaid
flowchart LR
  DOM["DOM CA 001"] -->|"Implements"| S1["SYS 1 REQ CA SYS1 001"]
  S1 -->|"Implements"| HAZ["HAZ HAZ CA 001"]
  HAZ -->|"Implements"| S2["SYS 2 SYS CA 002"]
  S2 -->|"Implements"| HW["HWE HWE CA 001"]
  HW -->|"Implements"| SW1["SWE 1 REQ CA SWE1 001"]
  SW1 -->|"Implements"| SW2["SWE 2 ARCH CA 002"]
  SW2 -->|"Implements"| SW3["SWE 3 MOD CA 003"]
  SW3 -->|"Implements"| SW4["SWE 4 MOD CA CODE 004"]
  ATP["ATP CA 002"] -.->|"Verifies"| S1
  STP["STP CA 005"] -.->|"Verifies"| S2
  ITP["ITP CA 005"] -.->|"Verifies"| SW2
  UTP["UTP CA 001"] -.->|"Verifies"| SW4
```

### 4.3 Functional / Safety / Interface Chains

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-CA-001` | Vehicle shall request AEB/MRM only through `ECU-CH-VDC` and cancel on ODD/confidence loss | `REQ-CH-FUN-004`, `REQ-CA-FUN-001` | `ATP-CA-001`, `ATP-CA-002` |
| `SYS.2` | `SYS2-CA-001` | Allocate prediction to `PRED`, MRM to `MRM`, periodic guarded publication to `REQ`, SOTIF/ODD to `SOTIF` on safety island | `REQ-CH-FUN-004` | `STP-CA-SYS2-001` |
| `SWE.1` | `SWE1-CA-001` | SSR: TTC and conflict prediction, confidence vector, bounded decel/steer limits, E2E P04 + SecOC and VDC ack | `REQ-CA-FUN-001`, `REQ-CA-IF-002` | `ITP-CA-SWE1-001` |
| `SWE.3` | `SWE3-CA-001` | Implement ODD/confidence cancellation state machine, dual-inverted request enable and bounded scenario logger | `MOD-CH-001`, `SF-CH-004` | `UTP-CA-SOTIF-001` |
| `SWE.4` | `SWE4-CA-001` | Saturated fixed-point prediction arithmetic, static arrays, bounded E2E CRC loop, guarded PDU publication | `REQ-CA-SAF-003` | `UTP-CA-SWE4-001` |

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `SYS1-CA-SAF-001` | `SG-CH-02` / `SG-CH-06` prevent unintended deceleration/yaw and avoid/mitigate collision in ODD | ASIL-D + SOTIF / 100–150 ms *(illustrative)* | `REQ-CH-SAF-004`, `HAZ-CH-001` | `ATP-CA-SYS1-001`, `STP-CA-HAZ-001` |
| `SYS.2` | `SYS2-CA-SAF-001` | TSR: independent safety evaluator, FFI/DFA, periodic E2E P04 + SecOC channel, VDC final gate | ASIL-D / 50 ms *(illustrative)* | `REQ-CA-SAF-002`, `REQ-CA-SAF-004` | `STP-CA-004`, `STP-CA-005` |
| `SWE.1` | `SWE1-CA-SAF-001` | SSR: confidence/ODD cancellation, VDC execution acknowledgement, request slew bound | ASIL-D / 50 ms *(illustrative)* | `REQ-CA-SAF-001`, `REQ-CA-IF-004` | `ITP-CA-003` |
| `SWE.3` | `SWE3-CA-SAF-001` | Dual-inverted `enable`/`enable_inv`, independent evaluator cross-check, Dem and SOTIF trigger log | ASIL-D / 50 ms *(illustrative)* | `MOD-CH-001` | `UTP-CA-REQ-001` |
| `SWE.4` | `SWE4-CA-SAF-001` | Guarded publication only when `(enable == 0xA55A) && (enable_inv == 0x5AA5) && E2E_OK && SecOC_OK && ODD_OK` | ASIL-D | `REQ-CA-SAF-003` | `UTP-CA-SWE4-001` |

---

## 5. Software Architecture and SWC Inventory

Mixed AUTOSAR architecture: `ara::com` DDS/SOME/IP planning services on `HPC-ADAS` Adaptive Platform feed an AUTOSAR CP safety evaluator on the physically separated `SAFETY-ISLAND`, which publishes guarded periodic E2E P04 + SecOC CAN FD frames to `ECU-CH-VDC`. Four ASIL-D/SOTIF SWCs derive directly from the D2 ancestor names.

```mermaid
flowchart TD
  subgraph APP["HPC ADAS Adaptive Platform and Safety Island"]
    PRED["SWC CH CA PRED TTC and conflict prediction"]
    MRM["SWC CH CA MRM minimum risk trajectory"]
    REQ["SWC CH CA REQ guarded periodic publication"]
    SOTIF["SWC CH CA SOTIF ODD confidence and trigger monitor"]
  end
  subgraph MID["AP Middleware and CP Safety Stack"]
    ARACOM["ara com DDS SOME/IP gPTP ara iam"]
    MACSEC["MACsec Ethernet safety status"]
    E2E["CP E2E Transformer P04 and SecOC"]
    VFB["CP RTE VFB and runnables"]
  end
  subgraph BSW["Safety Island BSW"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM signed ODD calibration"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["Safety Island MCAL"]
    CANFD["CAN FD driver"]
    HSM["HSM secure boot and key store"]
  end
  PRED <--> ARACOM
  MRM <--> ARACOM
  ARACOM <--> MACSEC
  ARACOM --> SOTIF
  SOTIF --> VFB
  VFB <--> REQ
  REQ <--> E2E
  E2E <--> CANFD
  HSM <--> E2E
  DEM <--> SOTIF
  DCM <--> SOTIF
  NVM <--> SOTIF
  WDG --> REQ
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task / service period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-CA-PRED` | Object-fusion TTC and conflict prediction, bounded deceleration envelope | `SWC-CH-CA-PRED` | ASIL-D / SOTIF *(partition pending DFA `G8`)* | 50 ms AP service | 4.0 ms on AP worker *(illustrative)* |
| `SWC-CH-CA-MRM` | Minimum-risk lateral/longitudinal trajectory and ADS fallback supervision | `SWC-CH-CA-MRM` | ASIL-D / SOTIF | 50 ms AP service | 3.0 ms *(illustrative)* |
| `SWC-CH-CA-SOTIF` | ODD status, perception confidence, triggering-condition detection and cancellation on safety island | `SWC-CH-CA-SOTIF` | ASIL-D / SOTIF | 20–50 ms island task | 1.1 ms |
| `SWC-CH-CA-REQ` | Independent evaluator, dual-inverted request enable, periodic E2E P04 + SecOC publication | `SWC-CH-CA-REQ` | ASIL-D | 10–20 ms island task | 0.9 ms |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-CH-CA-PRED` — TTC and Conflict Prediction

**Purpose:** consume gPTP-synchronised object tracks and ego motion, reject stale tracks, compute time-to-collision and required deceleration for each relevant obstacle, and output a bounded candidate deceleration within ODD limits.

```mermaid
flowchart LR
  OBJ["gPTP object tracks and lanes"] --> STALE["Timestamp and staleness guard"]
  EGO["Ego speed yaw and accel"] --> TTC["TTC and conflict prediction"]
  STALE --> TTC
  TTC --> BOUND["Bound decel to ODD and friction envelope"]
  BOUND --> OUT["Port CA_CandidateDecel and CA_TTC"]
```

```mermaid
flowchart TD
  START["50 ms prediction service"] --> STALE{"Object tracks fresh and time aligned"}
  STALE -->|"NO"| CANCEL["Publish no request and SOTIF stale trigger"]
  STALE -->|"YES"| TTC{"Conflict predicted within ODD horizon"}
  TTC -->|"NO"| MON["Monitor only"]
  TTC -->|"YES"| BOUND["Compute bounded decel and confidence"]
  BOUND --> OUT["Publish candidate request to SOTIF and MRM"]
  CANCEL --> OUT
  MON --> OUT
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `ara::com` object tracks, lanes, ego motion, map ODD | SI units, gPTP timestamp | Timestamp plausibility, `ara::iam` service auth | 50 ms *(illustrative)* |
| Out | `CA_CandidateDecel`, `CA_TTC`, `CA_PredConfidence` | m/s², s, ratio | To `SOTIF` / `MRM` within HPC + cross-check to island | 50 ms *(illustrative)* |

**Scheduling & calibration:** 50 ms service *(illustrative)*, WCET 4.0 ms *(illustrative)*; calibration: TTC horizon, object confirmation hysteresis, decel bound, ODD geometry; UN R152 AEB acceptance scenario targets remain type-approval gates.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Stale or unsynchronised object tracks | gPTP timestamp and age check | Cancel AEB/MRM, set SOTIF trigger | `U0293`, `CA_SOTIF_Trigger` *(illustrative)* |
| Prediction out of ODD bounds | Independent evaluator range check | Reject candidate request | `U0293` / `C1A20` *(illustrative)* |

### 6.2 `SWC-CH-CA-MRM` — Minimum-Risk Manoeuvre Supervision

**Purpose:** compute a bounded lateral path / steering request for ADS fallback or unavoidable collision, constrained by available lateral clearance, road friction and `ECU-CH-VDC` yaw stability envelope; cancel when driver control or ODD is lost.

```mermaid
flowchart LR
  FALL["ADS fallback and driver status"] --> MRM["MRM trajectory candidate"]
  PRED["Prediction and clearance"] --> MRM
  VDC["VDC yaw envelope"] --> CLIP["Clip lateral steer request"]
  MRM --> CLIP
  CLIP --> OUT["Port CA_MRM_SteerReq candidate"]
```

```mermaid
flowchart TD
  EN["50 ms MRM runnable"] --> FALL{"ADS fallback active and ODD valid"}
  FALL -->|"NO"| IDLE["No MRM request"]
  FALL -->|"YES"| CLR{"Lateral clearance and yaw envelope sufficient"}
  CLR -->|"NO"| CANCEL["Cancel MRM and request safe stop"]
  CLR -->|"YES"| BOUND["Compute bounded steer and decel candidate"]
  BOUND --> EVAL["Send to SOTIF and independent evaluator"]
  CANCEL --> EVAL
  IDLE --> EVAL
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | ADS fallback status, driver monitoring, lateral clearance, `CH_VDC_YawEnvelope` | enum, m, deg/s | E2E P04 + SecOC for VDC envelope | 50 ms *(illustrative)* |
| Out | `CA_MRM_SteerReq` candidate, `CA_MRM_Active` | deg, bool | To `SOTIF` / independent evaluator | 50 ms *(illustrative)* |

**Scheduling & calibration:** 50 ms service *(illustrative)*, WCET 3.0 ms *(illustrative)*; calibration: lateral acceleration limit, steer slew, clearance margin, ODD fallback policy *(illustrative)*.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Driver regain / ODD exit during MRM | Driver monitoring and ODD monitor | Cancel MRM request, return to driver control | `CA_SOTIF_Trigger`, `0x19` |
| Lateral clearance misestimate | Independent evaluator and VDC rejection | Cancel MRM, safe stop via brake channel | `U0293` *(illustrative)* |

### 6.3 `SWC-CH-CA-SOTIF` — ODD, Confidence and Triggering-Condition Monitor

**Purpose:** implement ISO 21448:2022 SOTIF supervision on the safety island: evaluate ODD validity, perception confidence and triggering conditions (low-confidence perception, split-mu, false-positive obstacle in a curve), and command immediate cancellation of AEB/MRM without removing driver braking.

```mermaid
flowchart LR
  ODD["Map weather and road ODD"] --> SOTIF["ODD confidence and trigger evaluation"]
  CONF["Perception and prediction confidence"] --> SOTIF
  TRIG["Split mu occlusion curve trigger flags"] --> SOTIF
  VDC["Execution deviation feedback"] --> SOTIF
  SOTIF --> OK["CA_SOTIF_OK"]
  SOTIF -->|"Triggered"| CANCEL["CA_SOTIF_Trigger and request cancellation"]
```

```mermaid
flowchart TD
  TOP["20 to 50 ms SOTIF runnable"] --> ODD{"ODD valid"}
  ODD -->|"NO"| CANCEL["Set CA_SOTIF_RESTRICTED and cancel requests"]
  ODD -->|"YES"| CONF{"Confidence above threshold"}
  CONF -->|"NO"| CANCEL
  CONF -->|"YES"| TRIG{"Triggering condition detected"}
  TRIG -->|"YES"| CANCEL
  TRIG -->|"NO"| ACK{"VDC execution acknowledged"}
  ACK -->|"NO"| CANCEL
  ACK -->|"YES"| OK["Publish CA_SOTIF_OK"]
  CANCEL --> LOG["Log scenario trigger and Dem event"]
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | ODD status, perception confidence, split-mu / occlusion / curve flags, `VDC_AuthAck` | enum, ratio, bitfield | E2E P04 + SecOC for external signals | 20–50 ms *(illustrative)* |
| Out | `CA_SOTIF_OK`, `CA_SOTIF_Trigger`, `CA_ODD_Status`, `CA_Confidence` DID | bool, bitfield, enum, ratio | Internal VFB -> `REQ`; DID via `Dcm` | 20–50 ms *(illustrative)* |

**Scheduling & calibration:** 20–50 ms *(illustrative)*, WCET 1.1 ms *(illustrative)*; calibration: confidence thresholds, trigger-condition catalogue, residual-risk acceptance criteria per ISO 21448:2022; scenario catalogue remains OEM-confidential.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| False-positive obstacle in curve / split-mu trigger | SOTIF scenario trigger detector | Cancel AEB/MRM, preserve driver braking, log trigger | `CA_SOTIF_Trigger`, `0x19` freeze frame |
| ODD mismatch between HPC and island | Cross-partition ODD consistency check | Inhibit AEB/MRM, restrict ODD | `U0300` *(illustrative)* |

### 6.4 `SWC-CH-CA-REQ` — Independent Evaluator and Guarded Publication

**Purpose:** host the independent ASIL-D safety evaluator, verify dual-inverted request enable, ODD/Confidence status, E2E P04 + SecOC freshness and VDC authority, and publish periodic protected `CA_AEB_DecelReq` / `CA_MRM_SteerReq` frames; default to cancellation on any fault.

```mermaid
flowchart LR
  CAND["Candidate decel and steer requests"] --> EVAL["Independent bound and plausibility check"]
  SOTIF["CA_SOTIF_OK and ODD status"] --> EVAL
  E2E["E2E P04 and SecOC status"] --> EVAL
  WDG["Cross partition watchdog"] --> EVAL
  EVAL --> DEC{"All ASIL D gates pass"}
  DEC -->|"YES"| DUAL["Dual inverted enable words"]
  DEC -->|"NO"| CANCEL["Cancel requests zero decel and steer"]
  DUAL --> PUB["Periodic E2E P04 plus SecOC CAN FD frames"]
  CANCEL --> DEM["Dem event and SOTIF scenario log"]
  PUB --> VDC["ECU CH VDC authority gate"]
```

```mermaid
sequenceDiagram
  autonumber
  participant PRED as SWC CH CA PRED
  participant SOTIF as SWC CH CA SOTIF
  participant REQ as SWC CH CA REQ
  participant VDC as ECU CH VDC
  participant BBW as ECU CH BBW and ESC
  PRED->>SOTIF: Candidate decel and confidence vector
  SOTIF->>REQ: CA_SOTIF_OK and ODD valid
  REQ->>REQ: Independent evaluator plus dual inverted enable
  REQ->>VDC: Periodic E2E P04 and SecOC CA_AEB_DecelReq
  VDC->>BBW: Gated decel request within ABS and ESC envelope
  BBW-->>VDC: Achieved deceleration feedback
  VDC-->>REQ: VDC_AuthAck E2E P04 and SecOC
  Note over PRED,BBW: Inject low confidence obstacle in curve and SecOC replay
  SOTIF->>REQ: CA_SOTIF_Trigger and ODD restricted
  REQ->>VDC: Zero decel and cancel MRM within 100 ms budget
  VDC-->>BBW: Cancel ADAS request driver braking preserved
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | Candidate decel/steer, `CA_SOTIF_OK`, `CA_ODD_Status`, `VDC_AuthAck`, `WdgM_Mode` | m/s², deg, enum, bool | Cross-partition protocol + E2E P04 + SecOC | 10–50 ms *(illustrative)* |
| In | UDS `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` | ISO 14229-1 | `0x27`/`0x29` auth + standstill safing | Event |
| Out | `CA_AEB_DecelReq`, `CA_MRM_SteerReq`, `CA_ODD_Status`, `CA_Confidence`, `CH_RXSWIN` | m/s², deg, enum, ratio, string | Periodic E2E P04 + SecOC; Dem / gateway | 10–20 ms *(illustrative)* |

**Scheduling & calibration:** 10–20 ms island task *(illustrative)*, WCET 0.9 ms *(illustrative)*; E2E MaxDeltaCounter bound to 10–20 ms cycle *(illustrative)*; SecOC freshness resynchronisation policy *(assumption)*; OTA blocked while `AEB_ACTIVE` / `MRM` / `CA_SOTIF_RESTRICTED` (`REQ-CA-SEC-004`).

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E CRC/counter or SecOC MAC/freshness failure | AUTOSAR E2E / SecOC verdict | Cancel AEB/MRM, security event log | `U0100`, `U0293`, `U1A00` *(illustrative)* |
| HPC safety-island partition FFI violation | MPU trap and WdgM | Cancel requests, island safe state | `B1342` *(illustrative)* |
| VDC rejection or execution deviation | Missing or negative `VDC_AuthAck` | Cancel AEB/MRM, preserve driver braking | `U0293`, `0x19` freeze frame |

---

## 7. Operating Modes and End-to-End Fault Injection

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ODD_MONITOR: Secure boot FFI and E2E P04 healthy
  INIT --> SAFE_CANCEL: Fatal self test or partition fault
  ODD_MONITOR --> AEB_ACTIVE: High confidence collision predicted and VDC gate pass
  ODD_MONITOR --> MRM_ACTIVE: ADS fallback with lateral clearance and VDC gate pass
  AEB_ACTIVE --> ODD_MONITOR: Threat resolved and VDC ack received
  MRM_ACTIVE --> ODD_MONITOR: Safe stop reached or driver control resumed
  AEB_ACTIVE --> SOTIF_RESTRICTED: Triggering condition or confidence loss
  MRM_ACTIVE --> SOTIF_RESTRICTED: ODD exit or VDC rejection
  ODD_MONITOR --> SOTIF_RESTRICTED: ODD invalid or sensor degradation
  SOTIF_RESTRICTED --> ODD_MONITOR: ODD revalidated and authenticated reset
  SOTIF_RESTRICTED --> SAFE_CANCEL: Second independent fault
  SAFE_CANCEL --> SERVICE: Fault latched and workshop repair
  SERVICE --> INIT: Authenticated repair and ignition cycle
```

```mermaid
sequenceDiagram
  autonumber
  participant SENS as ADAS perception and ODD
  participant PRED as SWC CH CA PRED
  participant SOTIF as SWC CH CA SOTIF
  participant REQ as SWC CH CA REQ
  participant VDC as ECU CH VDC
  participant ACT as ECU CH BBW ESC and EPS
  SENS->>PRED: Fused object tracks and ego motion
  PRED->>SOTIF: Candidate decel and confidence
  SOTIF->>REQ: CA_SOTIF_OK and ODD valid
  REQ->>VDC: Periodic E2E P04 and SecOC CA_AEB_DecelReq
  VDC->>ACT: Gated decel request
  Note over SENS,ACT: Inject false positive obstacle in curve plus SecOC replay frame
  SENS->>PRED: Low confidence track and curve trigger
  PRED->>SOTIF: Reduced confidence and trigger flag
  SOTIF->>REQ: CA_SOTIF_Trigger and ODD restricted
  REQ->>VDC: Cancel request zero decel within 100 ms budget
  VDC->>ACT: Cancel ADAS request driver braking preserved
  REQ->>SOTIF: Log SecOC replay rejection and scenario evidence
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`CA_ReqGate`):** ports `CandidateDecel`, `CandidateSteer`, `SotifState`, `OddStatus`, `E2EStatus`, `SecOCStatus`, `VdcAuthAck`; runnable `RE_CaReqGate_20ms`; internal data `uint16 enable_word`, `uint16 enable_inv_word`, `sint16 last_decel`; return codes `CA_OK (0)`, `CA_CANCEL (1)`, `CA_NOT_OK (2)`; error handling = clear both enable words, publish zero decel/steer, report Dem and SOTIF trigger.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, dual-inverted safety storage and guarded publication:

```c
#include "E2E.h"
#include "SecOC.h"
#include "Dem.h"
#include "Ca_Types.h"

#define CA_ENABLE_MAGIC     (0xA55AU)
#define CA_ENABLE_INVERSE   (0x5AA5U)
#define CA_OK               (0U)
#define CA_CANCEL           (1U)
#define CA_NOT_OK           (2U)

static uint16 Ca_EnableWord;
static uint16 Ca_EnableInvWord;

static void Ca_CancelRequests(void)
{
    Ca_EnableWord = 0U;
    Ca_EnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Ca_ReqGate_20ms(sint16 candidate_decel,
                      uint16 sotif_state,
                      uint16 odd_status,
                      uint16 e2e_status,
                      uint16 secoc_status,
                      uint16 vdc_auth_ack,
                      sint16 *pub_decel)
{
    if (pub_decel == NULL_PTR) {
        Ca_CancelRequests();
        return CA_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (secoc_status != SECOC_OK) ||
        (sotif_state != CA_SOTIF_OK) || (odd_status != CA_ODD_OK) ||
        (vdc_auth_ack != CA_VDC_ACK_OK)) {
        Ca_CancelRequests();
        *pub_decel = 0;
        Dem_ReportErrorStatus(DEM_EVENT_CA_CANCEL, DEM_EVENT_STATUS_FAILED);
        return CA_CANCEL;
    }
    if ((candidate_decel < 0) || (candidate_decel > CA_MAX_DECEL)) {
        Ca_CancelRequests();
        *pub_decel = 0;
        Dem_ReportErrorStatus(DEM_EVENT_CA_BOUND, DEM_EVENT_STATUS_FAILED);
        return CA_NOT_OK;
    }
    if ((Ca_EnableWord != CA_ENABLE_MAGIC) ||
        (Ca_EnableInvWord != CA_ENABLE_INVERSE)) {
        Ca_EnableWord = CA_ENABLE_MAGIC;
        Ca_EnableInvWord = CA_ENABLE_INVERSE;
    }
    *pub_decel = candidate_decel;
    return CA_OK;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **SOTIF is a genuine, separate assurance argument.** ISO 21448:2022 addresses hazardous behaviour without E/E malfunction, including functional insufficiencies and triggering conditions such as false-positive AEB in a curve with a non-road object; `ECU-CH-CA` cannot be assured by ISO 26262 alone and requires a scenario catalogue, ODD limits and residual-risk argument ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26; D2 `REQ-CH-SAF-004`).
- **FFI / ASIL decomposition caveat (`G8`) is binding, not optional.** Adaptive Platform compute is an SEooC; ISO 26262-9:2018 Table 1 allows only `D(D)+QM(D)`, `C(D)+A(D)` or `B(D)+B(D)` with proven independence and Clause 7 dependent-failure analysis, and ISO 26262-6:2018 7.4.8 constrains mixed-ASIL coexistence ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26). An independent safety evaluator on `SAFETY-ISLAND` plus `ECU-AD-CA` redundant channel is the concrete architectural answer; diagrams alone grant no decomposition credit.
- **E2E is detection-only and event-triggered DDS is not a safety channel.** AUTOSAR E2E Profile 4/5 assumes periodic or semi-periodic traffic and requires consumer MaxDeltaCounter and timeout reaction; the `CA` → `VDC` safety channel therefore uses periodic E2E P04 frames plus SecOC MAC/freshness and consumer cancellation, with MACsec and `ara::iam` protecting Ethernet planning services ([AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26).
- **Actuation authority stays in D2.** UN R13-H Annex 9 Part A / FMVSS 126 require ESC individual four-wheel torque and allow ESC to remain active when ABS/TCS are active; `CA` requests are always gated by `ECU-CH-VDC` against ABS slip ceilings and ESC yaw stability so ADAS cannot destabilise the vehicle ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), [eCFR 49 CFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26).
- **50 ms cycle, 100 ms heartbeat and 100–150 ms FTTI are assumptions** pending HARA, SOTIF scenario sign-off and HIL timing measurement (D2 `G11`); UDS `0x27` SecurityAccess is distinct from `0x29` Authentication per ISO 14229-1:2026.

## References

1. ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF, ODD, triggering conditions, residual risk) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
2. ISO 26262-5:2018 — Hardware-level development — [iso.org](https://www.iso.org/standard/68387.html); ISO 26262-9:2018 — ASIL decomposition Table 1, coexistence Clause 6, dependent failures Clause 7 — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
3. ISO 26262-6:2018 — Software partitioning, 7.4.8–7.4.9 — [ISO 26262-6:2018 PDF mirror](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) — accessed 2026-12-26.
4. UN Regulation No. 13-H — consolidated 2015 text (§2.25 ESC definition, Annex 9 Part A) — [EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29); 02 series (EU 2026/502) — [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) — accessed 2026-12-26.
5. US eCFR 49 CFR 571.126 — Electronic stability control systems for light vehicles — [ecfr.gov](https://www.ecfr.gov/current/title-49/section-571.126) — accessed 2026-12-26.
6. AUTOSAR FO R24-11 — E2E Protocol Specification (Profiles 4 and 5, detection-only, periodic-data assumption) — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); AUTOSAR FO Security Overview — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
7. ISO/SAE 21434:2021 — [iso.org](https://www.iso.org/standard/70918.html); UN R155 / UN R156 (SUMS, RXSWIN, safe-state update gate) — [unece.org vehicle regulations](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
8. UNECE vehicle regulations family (UN R152 AEB, UN R10 EMC) — [unece.org transport vehicle regulations](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
9. Repository baselines and D2 evidence — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, TARA, SOTIF scenario catalogue, ODD definition, confidence thresholds and per-goal FTTI/FDTI/FRTI are not public: ASIL-D partition allocation, `C(D)+A(D)` / `B(D)+B(D)` decomposition claims, 50 ms cycle, 100 ms heartbeat and 100–150 ms end-to-end FTTI are *(illustrative)* / *(assumption)* pending DFA and scenario sign-off (`G8`, `G11`).
- All DTC hex families (`U0293`, `U0100`, `U0300`, `U1A00`, `C1A20`), E2E Data IDs, SecOC freshness values and calibration bounds (TTC horizon, confidence thresholds, decel and steer limits, slew rates) are *(illustrative)* / *(assumption)*.
- Exact split of prediction vs safety evaluation between `HPC-ADAS`, `ECU-AD-CA` and `ECU-CH-VDC`, MACsec key management, DoIP gateway routing and OTA campaign gating require D2/D3 system-level integration agreement.

