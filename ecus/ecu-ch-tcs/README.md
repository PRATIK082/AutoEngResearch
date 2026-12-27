# ECU-CH-TCS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tcs.md).

# ECU-CH-TCS — Traction Control ECU: Deep Per-ECU V-Model Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D2 Chassis, Braking & Dynamics  
**Canonical ID:** `ECU-CH-TCS` — Traction Control ECU (input `USER-13`) · **Domain SWC ancestors:** `SWC-CH-TCS-SLIP`, `SWC-CH-TCS-TRQ`, `SWC-CH-TCS-BRD`, `SWC-CH-TCS-DIA`  
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, bench and HIL sign-off *(assumption)*.  
**Baselines:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md) · [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) · [Diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md). Local-only tooling is referenced as plain-code `spec-kit` and `spec-kit-v-model` (no links).  
**Sourcing rule:** All numeric values not quoted from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*. Diagram labels are quoted ASCII; only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` are used.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-TCS` is the ASIL-D safety-island controller that prevents excessive driven-wheel slip during acceleration by combining **propulsion-torque truncation** with **individual differential braking**. It consumes four wheel-speed channels, longitudinal and lateral acceleration, steering angle, driver accelerator demand and powertrain torque/regen availability; computes per-wheel slip ratio and drive-wheel acceleration; and publishes a bounded `CH_TCS_TorqueCut` (Nm) request to `ECU-PT-VCU` / `ECU-PT-ECM` / `ECU-PT-MCU` / `ECU-PT-EAXLE` plus a `CH_TCS_BrakeDiff` (bar) request to `ECU-CH-ESC` / `ECU-CH-EBCM`. Its regulatory coupling is fixed by **UN R13-H §2.25.5** (ESC definition includes "modification of propulsion torque"), **Annex 9 Part A 2.3** (ESC remains activatable when ABS or TCS is active) and **FMVSS 126 S5.1.3** (ESC activatable even when TCS is active) ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), [eCFR 49 CFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26). ABS / ESC stability authority always overrides TCS requests so traction intervention cannot violate the ABS slip ceiling or provoke yaw instability on split-mu.

**Working concept in one sentence:** sense wheel speeds and driver propulsion demand -> plausibilise drive-wheel slip -> arbitrate torque truncation before differential braking -> gate every powertrain and brake request through an independent safety monitor with E2E/SecOC -> fail silent by zeroing the torque-cut request and releasing differential braking so driver propulsion and service braking return.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-TCS` — Traction Control ECU | Master catalogue §3 `USER-13` |
| Host | `SAFETY-ISLAND` — dedicated ASIL-D controller co-located with the hydraulic modulator / brake control electronics, functionally separate from powertrain torque control | Master catalogue §3; D2 `G1` |
| SoC class | AURIX TC3x-class 32-bit safety MCU with lockstep pair, hardware safety monitor, HSM and CAN FD peripherals *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS, COM/CAN FD, E2E Profile 5 (wheel-speed and torque PDUs), Dem/Dcm/FiM/NvM/WdgM/Csm/SecOC, HSM secure boot | Protocol §2; [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | `SG-CH-01` prevent unintended loss of service braking and `SG-CH-02` prevent unintended yaw torque / unintended deceleration *(OEM HARA pending)*; ASIL-D hardware reference targets PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; `REQ-CH-SAF-001` |
| FTTI / cycle | 20 ms *(illustrative — domain baseline, not HARA-derived)* for torque-cut supervision; 5–10 ms slip and arbitration task *(illustrative)*; 2–5 ms brake-modulator interface for differential braking *(illustrative)* | `REQ-CH-PERF-003`, D2 §6 `ECU-CH-TCS` |
| Power envelope | 12 V nominal LV supply, 9–16 V full performance *(assumption)*, cold-crank dip to 6 V *(illustrative)*, ISO 16750 / LV 124 transient survival *(qualification target)*; supply from `PWR-LV-CRITICAL` | `REQ-CH-ENV-002`, `REQ-CH-ENV-003` |
| Thermal envelope | -40 to +125 C junction-grade *(assumption)*; -40 to +85 C ambient *(assumption)*; thermal derate of differential-brake duty above 105 C board temperature *(illustrative)* | `REQ-CH-ENV-004` |
| Compute / memory budget | 15–25 % CPU load at 10 ms task, 1–2 MB Flash, 128–256 KB RAM, 32 KB NvM calibration and freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): regen-torque truncation coordinated with `ECU-PT-VCU`/`ECU-PT-EAXLE` and friction-blend limits; `VAR-PSUV-001` (premium SDV/ADS): ADS torque request accepted only via `ECU-CH-VDC` with E2E + SecOC and SOTIF cancellation; `VAR-CVAN-001` (commercial van): UN R13 Annex 13 ABS/ESC concurrent traction authority. `ABS`+`ESC`+`TCS`+`HSA` packaging merges into `ECU-CH-EBCM` while `ECU-CH-TCS` functional ID, DTC ownership and `Implements` traces remain intact | `REQ-CH-VAR-001..004`; D2 §6 consolidation note |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-TCS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-silent torque/brake authority loop | **PASS — binding** | Retain `SAFETY-ISLAND` / `EDGE`; torque-cut arbiter not hosted on zonal QM compute |
| `G2` | Regional I/O, high channel count, local power switching | Not primary (wheel-speed and brake modulator I/O are brake-local) | Differential brake commands are executed on the brake modulator |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Delegated | Driver intent and ADS torque planning on `HPC-ADAS`; final authority gate stays in D2 |
| `G4` | Safety redundancy / variant portability | Conditional | Independent rail, clock and E2E/SecOC channel for powertrain torque interface |
| `G5` | Certified legacy algorithm reuse | Conditional | In `VAR-CEV-001` / `VAR-CVAN-001`, merge into `ECU-CH-EBCM` with signed variant coding; retain ASIL-D DTC ownership |

```mermaid
flowchart TD
  START["Candidate function TCS drive wheel slip control"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH TCS"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS planning only"]
  ISLAND --> G4{"G4 redundancy or variant portability"}
  G4 -->|"YES"| IND["Add independent rail clock and protected CAN FD"]
  G4 -->|"NO"| DED["Dedicated single island ECU"]
  IND --> G5{"G5 certified legacy algorithm reuse"}
  DED --> G5
  G5 -->|"YES VAR CEV or CVAN"| EBCM["Merge into ECU CH EBCM keeping ASIL D traces"]
  G5 -->|"NO"| KEEP["Keep ECU CH TCS functional ID"]
```

```mermaid
flowchart LR
  subgraph SENS["Vehicle and powertrain inputs"]
    WSS["4 wheel speed sensors"]
    IMU["Longitudinal and lateral accel IMU"]
    SAS["Steering wheel angle sensor"]
    ACC["Driver accelerator demand"]
    PT["ECU PT VCU ECM MCU EAXLE torque and regen status"]
    VDC["ECU CH VDC stability coordinator"]
  end
  subgraph ECU["ECU CH TCS SAFETY ISLAND"]
    SLIP["SWC CH TCS SLIP"]
    TRQ["SWC CH TCS TRQ"]
    BRD["SWC CH TCS BRD"]
    DIA["SWC CH TCS DIA"]
    RTE["AUTOSAR CP RTE and E2E Transformer"]
  end
  subgraph ACT["Protected actuators"]
    TORQUE["Powertrain torque truncation interface"]
    DIFF["ESC EBCM differential brake interface"]
    WARN["TCS and ESC telltale and Dem"]
  end
  WSS -->|"1 ms pulse integration"| SLIP
  IMU -->|"E2E P04"| DIA
  SAS -->|"E2E P05"| DIA
  ACC -->|"E2E P05"| DIA
  PT -->|"Torque and regen availability E2E P05"| DIA
  VDC <-->|"Yaw and ABS ceiling arbitration"| DIA
  DIA <--> RTE
  RTE <--> SLIP
  RTE <--> TRQ
  RTE <--> BRD
  SLIP -->|"Drive wheel slip and accel"| TRQ
  TRQ -->|"Raw torque cut request"| DIA
  BRD -->|"Raw differential brake request"| DIA
  DIA -->|"Guarded E2E protected request"| TORQUE
  DIA -->|"Guarded E2E protected request"| DIFF
  DIA --> WARN
```

```mermaid
flowchart LR
  subgraph PATHS["Authority and fallback topology"]
    DRV["Driver accelerator and brake pedals"]
    TCS["ECU CH TCS torque arbiter"]
    VCU["ECU PT VCU and drive inverters"]
    ESC["ECU CH ESC or EBCM modulator"]
    VDC["ECU CH VDC stability gate"]
  end
  DRV -->|"Demand baseline"| VCU
  DRV -->|"Service brake demand"| ESC
  TCS -->|"Bounded negative torque offset only"| VCU
  TCS -->|"Differential pressure within ABS ceiling"| ESC
  VDC <-->|"Yaw override higher priority"| TCS
  VDC <-->|"Torque limit and stability override"| VCU
  TCS -->|"Fail silent zero torque cut and no diff brake"| DRV
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-TCS-001` | Launch traction control on low-adhesion surface | Driver | IG_ON, `ARMED`, drive torque demand > 0, driven-wheel slip above target | Slip estimate -> torque truncation first -> differential brake if residual slip -> stable launch | ASIL-D | `UC-CH-002`, `REQ-CH-FUN-002`, `ECU-CH-TCS` |
| `UC-TCS-002` | Split-mu acceleration with yaw protection | Driver + road | Left/right wheel friction split and drive-wheel spin | Torque cut plus inner-wheel differential brake bounded by `ECU-CH-VDC` yaw envelope | ASIL-D | `UC-CH-002`, `REQ-CH-FUN-002`, `ECU-CH-TCS`, `ECU-CH-VDC` |
| `UC-TCS-003` | Concurrent TCS + ABS + ESC | Driver | Braking during powered cornering on low-mu | ABS slip ceiling takes priority; ESC yaw moment and TCS torque limit coexist per UN R13-H Annex 9 Part A 2.3 and FMVSS 126 S5.1.3 | ASIL-D | `UC-CH-001`, `UC-CH-002`, `ECU-CH-TCS`, `ECU-CH-ESC` |
| `UC-TCS-004` | BEV regen-to-friction handback on slip | Driver + BEV | Regen torque active while drive wheel approaches slip limit | E2E regen truncation -> friction torque replaces removed regen -> no deceleration discontinuity | ASIL-D | `UC-CH-002`, `REQ-CH-VAR-001`, `ECU-CH-TCS`, `ECU-PT-VCU` |
| `UC-TCS-005` | Fault degradation and safe torque release | Driver / workshop | Stale torque request, slip misestimate, E2E/SecOC loss or powertrain lost communication | Zero `CH_TCS_TorqueCut`, release `CH_TCS_BrakeDiff`, keep driver torque and service brake, yellow warning + DTC | ASIL-D | `UC-CH-012`, `REQ-CH-DIA-002`, `ECU-CH-TCS` |
| `UC-TCS-006` | Authenticated calibration and diagnostic routine | Workshop | UDS session via DoIP, standstill, no active slip intervention | `0x27`/`0x29` auth -> `0x19` freeze frame, `0x2E` signed slip threshold coding, `0x31` torque-interface plausibility test | ASIL-D / SEC | `UC-CH-012`, `REQ-CH-SEC-004`, `ECU-CH-TCS` |

```mermaid
flowchart TD
  IN["Plausibilised drive wheel slip accel and driver demand"] --> ACT{"TCS slip above target"}
  ACT -->|"NO"| PASS["Pass through driver torque demand"]
  ACT -->|"YES"| YAW{"VDC yaw stability limit active"}
  YAW -->|"YES"| DEG["Yield to ESC yaw moment and ABS ceiling"]
  YAW -->|"NO"| TRQ["Compute bounded torque truncation first"]
  TRQ --> RES{"Residual driven wheel slip"}
  RES -->|"YES"| BRD["Request differential brake within ABS ceiling"]
  RES -->|"NO"| HOLD["Hold reduced torque"]
  DEG --> GATE{"Independent safety monitor gate pass"}
  HOLD --> GATE
  BRD --> GATE
  PASS --> GATE
  GATE -->|"YES"| OUT["Guarded E2E protected torque and brake requests"]
  GATE -->|"NO"| SAFE["Zero torque cut release differential brake yellow warning"]
```

---

## 3. Mandatory Requirement Types (8 Types, 30 Rows)

All rows use the 8-column level-chain record format of the Decomposition Standard §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit).

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-FUN-001` | SYS.1 / SWE.1 | Limit driven-wheel slip under acceleration using bounded propulsion-torque truncation as the primary actuator | `REQ-CH-FUN-002`; UN R13-H §2.25.5 propulsion-torque modification | ASIL-D / P0 | `REQ-CH-FUN-002`, `UC-CH-002` | `ATP-TCS-001` low-mu launch; `STP-TCS-001` HIL | `UC-TCS-001` |
| `REQ-TCS-FUN-002` | SWE.1 / SWE.3 | Apply individual differential braking on slipping driven wheels only after torque truncation, strictly within the ABS slip ceiling | UN R13-H Annex 9 Part A 2.3 and FMVSS 126 S5.1.3 concurrent operation | ASIL-D / P0 | `REQ-CH-FUN-002` | `ITP-TCS-BRD-001` modulator integration | `UC-TCS-002`, `UC-TCS-003` |
| `REQ-TCS-FUN-003` | SYS.1 / SWE.3 | Yield to `ECU-CH-VDC` / `ECU-CH-ESC` yaw stability authority and never generate a yaw moment that increases yaw-rate error on split-mu | `REQ-CH-FUN-002` | ASIL-D / P0 | `REQ-CH-FUN-002`, `UC-CH-002` | `STP-TCS-002` split-mu HIL | `UC-TCS-002` |
| `REQ-TCS-FUN-004` | SWE.1 | Coordinate regen torque truncation with `ECU-PT-VCU` and friction replacement so deceleration continuity is maintained on BEV variants | `REQ-CH-VAR-001`; Annex 6 §5.2.5 footnote 6 | ASIL-D / P1 | `REQ-CH-VAR-001` | `ITP-TCS-004` BEV HIL blend | `UC-TCS-004` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-PERF-001` | SYS.1 | Detect drive-wheel slip rise and issue torque-truncation request within the 20 ms TCS FTTI budget *(illustrative — pending HARA)* | D2 §6 `ECU-CH-TCS` 20 ms *(illustrative)* | ASIL-D / P0 | `REQ-CH-PERF-003` | `STP-TCS-003` HIL slip-step injection | `UC-TCS-001` |
| `REQ-TCS-PERF-002` | SYS.2 / SWE.2 | Run slip estimation and arbitration at 5–10 ms with bounded jitter and no task overrun *(illustrative)* | FTTI allocation *(illustrative)* | ASIL-D / P0 | `REQ-CH-PERF-003` | `ITP-TCS-002` OS timing trace | `UC-TCS-001`, `UC-TCS-003` |
| `REQ-TCS-PERF-003` | SYS.1 | Detect a stale or missing powertrain torque acknowledgement and release the torque-cut request within 20 ms *(illustrative)* | Prevent unintended deceleration or torque fighting | ASIL-D / P0 | `REQ-CH-SAF-001` | `STP-TCS-004` powertrain timeout injection | `UC-TCS-005` |
| `REQ-TCS-PERF-004` | SWE.3 | Bound torque-cut slew rate to a calibrated gradient *(illustrative)* to prevent driveline shock and unintended yaw transient | Driveline and SOTIF hazard mitigation *(assumption)* | ASIL-D / P1 | `REQ-CH-FUN-002` | `UTP-TCS-TRQ-001` boundary test | `UC-TCS-001` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-SAF-001` | SYS.1 | `SG-CH-02` prevent unintended yaw torque or unintended deceleration; FTTI 20 ms *(illustrative)*; safe state = zero torque-truncation request, release differential brake, preserve driver propulsion and service braking | HARA pending; `REQ-CH-SAF-001` | ASIL-D / P0 | `REQ-CH-SAF-001`, `HAZ-CH-001` | `ATP-TCS-002`, `STP-TCS-004` | `UC-TCS-005` |
| `REQ-TCS-SAF-002` | SYS.2 / HWE | Achieve ASIL-D hardware reference targets PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % with lockstep core pair, independent watchdog and dual-rail supply | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; decomposition `B(D)+B(D)` only with proven independence | ASIL-D / P0 | `REQ-CH-SAF-001`, `REQ-CH-PERF-005` | `STP-TCS-005` FMEDA and fault injection | `UC-TCS-005` |
| `REQ-TCS-SAF-003` | SWE.1 / SWE.3 | Gate every torque-cut and differential-brake request on dual-inverted enable words, E2E CRC/counter/timeout verdict, slip plausibility and torque-slew bound | ISO 26262-6 defensive pattern and `REQ-CH-SAF-003` | ASIL-D / P0 | `REQ-CH-SAF-003`, `MOD-CH-001` | `UTP-TCS-DIA-001`, `ITP-TCS-003` | `UC-TCS-001`, `UC-TCS-005` |
| `REQ-TCS-SAF-004` | SYS.2 | Enforce FFI between TCS ASIL-D tasks and QM comfort / traction-mode tasks on any shared host; otherwise inherit ASIL-D | ISO 26262-9:2018 Clause 6 and ISO 26262-6:2018 7.4.9 | ASIL-D / P0 | `REQ-CH-SAF-005`, `G8` | `STP-TCS-006` interference and bus-load test | `UC-TCS-005` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signed A/B images and rollback protection before permitting torque-cut publication | UN R155 / ISO/SAE 21434 against forged traction calibration | ASIL-D / SEC-P0 | `REQ-CH-SEC-001` | `STP-TCS-007` signed/unsigned image test | `UC-TCS-006` |
| `REQ-TCS-SEC-002` | SYS.2 / SWE.2 | Protect torque-cut and differential-brake PDUs with AUTOSAR E2E P05 and VDC/ADS PDUs with P04 + SecOC MAC and freshness value | `REQ-CH-SEC-002`; spoofing / replay TARA | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-TCS-005` replay and MAC mismatch test | `UC-TCS-003`, `UC-TCS-006` |
| `REQ-TCS-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` slip-threshold writes and `0x31` torque-interface routines unless UDS `0x27`/`0x29` authentication passes at standstill with zero drive demand *(assumption)* | `REQ-CH-SEC-004`; workshop safing | ASIL-D / SEC-P1 | `REQ-CH-SEC-004` | `ITP-TCS-006` negative-response test | `UC-TCS-006` |
| `REQ-TCS-SEC-004` | SYS.2 | Block OTA activation while `TCS_ACTIVE` is set and log integrity violations to `ECU-SY-EDR` / IDS | `REQ-CH-SEC-003`; UN R156 safe-state gate | ASIL-D / SEC-P1 | `REQ-CH-SEC-003` | `ATP-TCS-003` OTA inhibition test | `UC-TCS-006` |

### 3.5 Type 5 — Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and via DoIP ISO 13400 gateway | `REQ-CH-DIA-001` | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-TCS-006` UDS conformance | `UC-TCS-006` |
| `REQ-TCS-DIA-002` | SWE.1 | Latch DTC plus freeze frame and drive yellow TCS/ESC telltale for wheel-speed plausibility, drive-slip misestimate, stale torque request, differential-brake fault, E2E/SecOC loss and lost powertrain communication | `REQ-CH-DIA-002` | ASIL-D / P0 | `REQ-CH-DIA-002` | `STP-TCS-004` fault-injection matrix | `UC-TCS-005` |
| `REQ-TCS-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for torque-interface plausibility and slip estimator self-check only under authenticated standstill safing *(DTC hex families illustrative)* | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-TCS-007` routine abort test | `UC-TCS-006` |
| `REQ-TCS-DIA-004` | SYS.2 | Report RXSWIN, part number and calibration-signature DIDs for `ECU-SY-VHM` / `ECU-SY-UCM` campaign gating | `REQ-CH-DIA-005`, UN R156 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-TCS-003` RXSWIN check | `UC-TCS-006` |

### 3.6 Type 6 — Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, configure drive-slip targets and regen-truncation slew for `ECU-PT-VCU` / `ECU-PT-EAXLE` and preserve friction-blend continuity | `REQ-CH-VAR-001` | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-TCS-004` BEV launch and regen handback | `UC-TCS-004` |
| `REQ-TCS-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, accept ADS torque-limiting requests only via `ECU-CH-VDC` with E2E + SecOC and cancel on ODD or confidence loss | `REQ-CH-VAR-002`, ISO 21448:2022 | ASIL-D / P0 | `REQ-CH-VAR-002` | `STP-TCS-008` SOTIF trigger injection | `UC-TCS-003` |
| `REQ-TCS-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure UN R13 ABS/ESC concurrent traction parameters through signed variant coding | `REQ-CH-VAR-003`; [UN R13 Rev.9](https://unece.org/sites/default/files/2024-03/R013r9e.pdf), accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-TCS-005` heavy-vehicle traction test | `UC-TCS-001` |
| `REQ-TCS-VAR-004` | SWE.2 / SWE.3 | Preserve one signed variant-coding source of truth so a packaging merge into `ECU-CH-EBCM` never drops safety goals, DTC ownership or `Implements` traces | `REQ-CH-VAR-004` | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-TCS-008` variant-matrix audit | `UC-TCS-006` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-IF-001` | SYS.2 / SWE.2 | Protect wheel-speed, accelerator and powertrain-torque PDUs with AUTOSAR E2E Profile 5 (CRC-16 0x1021, 8-bit counter, implicit 16-bit Data ID) and VDC/IMU PDUs with Profile 4 (CRC-32P4 0x1F4ACFB13, 16-bit counter, 32-bit Data ID), little-endian encoding | [AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; `REQ-CH-IF-001` | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-TCS-005` CRC/counter/timeout injection | `UC-TCS-001`, `UC-TCS-003` |
| `REQ-TCS-IF-002` | SWE.1 | Publish `CH_TCS_TorqueCut` (Nm, non-negative truncation magnitude), `CH_TCS_BrakeDiff` (bar), `CH_TCS_SlipTarget` (ratio) and `CH_TCS_Active` (bool) with explicit units, scaling and timeout supervision | D2 §6 `ECU-CH-TCS` signal list | ASIL-D / P0 | `REQ-CH-IF-003` | `ITP-TCS-002` signal matrix check | `UC-TCS-001`, `UC-TCS-002` |
| `REQ-TCS-IF-003` | SWE.1 | Sense `CH_WSS_1..4` (rad/s), `CH_PT_TorqueAvail` (Nm) and `CH_PT_RegenAvail` (bool) with E2E P05; on powertrain timeout > 20 ms *(illustrative)* zero the torque-cut request | `REQ-CH-IF-003`, `REQ-CH-IF-001` | ASIL-D / P0 | `REQ-CH-IF-003` | `STP-TCS-004` powertrain timeout injection | `UC-TCS-005` |
| `REQ-TCS-IF-004` | SWE.2 | Accept VDC / ADS stability and torque-limit requests only with valid E2E + SecOC and heartbeat <= 100 ms *(illustrative)*; on loss cancel external request without cancelling driver demand | `REQ-CH-IF-004` | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-TCS-008` heartbeat loss | `UC-TCS-003` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-TCS-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so disturbance cannot cause spurious torque-cut or differential-brake requests | `REQ-CH-ENV-001`; UN R13-H Annex 6 §4.3 EMC principle | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-TCS-009` EMC chamber | `UC-TCS-005` |
| `REQ-TCS-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without corrupting calibration or issuing unsafe torque/brake commands | `REQ-CH-ENV-002` | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-TCS-010` supply transient bench | `UC-TCS-005` |
| `REQ-TCS-ENV-003` | SYS.2 / HWE | Feed TCS critical rail from `PWR-LV-CRITICAL` independent of comfort shedding; one eFuse trip shall never remove both TCS arbitration and ABS/ESC differential-brake execution | `REQ-CH-ENV-003` | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-TCS-005` power fault injection | `UC-TCS-003`, `UC-TCS-005` |
| `REQ-TCS-ENV-004` | HWE / SWE.1 | Thermally derate differential-brake duty above 105 C board temperature *(illustrative)* while preserving driver propulsion and service braking | `REQ-CH-ENV-004` | ASIL-D / P1 | `REQ-CH-ENV-004` | `ATP-TCS-006` thermal soak | `UC-TCS-001` |

---

## 4. V-Model Chain with Paired ATP / STP / ITP / UTP

Pairing rule: every `REQ-TCS-*` has an `ATP-TCS-*` acceptance criterion at SYS.1; every `SYS-TCS-*` / `HAZ-TCS-*` has an `STP-TCS-*` system or fault-injection test; every `ARCH-TCS-*` has an `ITP-TCS-*` target-bus integration test; every `MOD-TCS-*` has a `UTP-TCS-*` unit test. All gates are *target* `**Status**: Approved` pending OEM HARA and HIL sign-off *(assumption)*. No `Implements` directive may skip from `DOM`/`SYS.1` directly to `MOD` without `SYS.2`/`SWE.1`/`SWE.2`.

| Level | ASPICE 4.1 / ISO 26262 work product | Development artifact ID | Paired test plan ID | Objective and pass gate | Status |
|---|---|---|---|---|---|
| `DOM` | SYS.1 extraction context; stakeholder requirements | `DOM-TCS-001` | `ATP-TCS-DOM-001` | UN R13-H §2.25.5 / Annex 9 Part A 2.3 / FMVSS 126 S5.1.3 traction-stability envelope | **Status**: Approved *(target)* |
| `SYS.1` | SYS.1 Extract System Requirements; HARA | `REQ-TCS-SYS1-001` | `ATP-TCS-SYS1-001` | Launch slip control, split-mu stability, 20 ms *(illustrative)* FTTI and safe torque release | **Status**: Approved *(target)* |
| `HAZ` | ISO 26262-3 HARA and Safety Goals | `HAZ-TCS-001` | `STP-TCS-HAZ-001` | `SG-CH-01` / `SG-CH-02` allocation to unintended deceleration and yaw torque *(assumption)* | **Status**: Approved *(target)* |
| `SYS.2` | SYS.2 Analyze / SYS.3 Allocate; TSR, FFI, safe state | `SYS-TCS-002` | `STP-TCS-SYS2-001` | Torque-first / brake-second arbitration, VDC priority, FFI and decomposition boundary | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3 hardware safety mechanisms | `HWE-TCS-001` | `STP-TCS-HWE-001` | Lockstep, dual-rail, independent watchdog, UN R10 / LV 124 qualification | **Status**: Approved *(target)* |
| `SWE.1` | SWE.1 Specify Software Requirements; SSR | `REQ-TCS-SWE1-001` | `ITP-TCS-SWE1-001` | SSR slip plausibility, E2E P04/P05 verdict gating, torque slew bound, Dem behaviour | **Status**: Approved *(target)* |
| `SWE.2` | SWE.2 Design Software Architecture; SWC/RTE/VFB | `ARCH-TCS-002` | `ITP-TCS-SWE2-001` | Four-SWC partitioning, scheduling, port interfaces, AUTOSAR CP layers | **Status**: Approved *(target)* |
| `SWE.3` | SWE.3 Detail Software Design (repository convention) | `MOD-TCS-003` | `UTP-TCS-SWE3-001` | Runnables, torque/brake phase state machines, debounce, dual-inverted enable | **Status**: Approved *(target)* |
| `SWE.4` | SWE.3 construction + SWE.4 Verify Software Units | `MOD-TCS-CODE-004` | `UTP-TCS-SWE4-001` | MISRA C:2025 / CERT C, static allocation, guarded publication | **Status**: Approved *(target)* |

### 4.1 Status Gates and `Implements`-Directive Trace

- `DOM-TCS-001`: **Status**: Approved *(target)*; paired `ATP-TCS-DOM-001`; **Implements**: `REQ-CH-FUN-002`, `REQ-CH-SAF-001`.
- `REQ-TCS-SYS1-001`: **Status**: Approved *(target)*; paired `ATP-TCS-SYS1-001`; **Implements**: `DOM-TCS-001`.
- `HAZ-TCS-001`: **Status**: Approved *(target)*; paired `STP-TCS-HAZ-001`; **Implements**: `REQ-TCS-SYS1-001`.
- `SYS-TCS-002`: **Status**: Approved *(target)*; paired `STP-TCS-SYS2-001`; **Implements**: `HAZ-TCS-001`, `REQ-TCS-SYS1-001`.
- `HWE-TCS-001`: **Status**: Approved *(target)*; paired `STP-TCS-HWE-001`; **Implements**: `SYS-TCS-002`.
- `REQ-TCS-SWE1-001`: **Status**: Approved *(target)*; paired `ITP-TCS-SWE1-001`; **Implements**: `SYS-TCS-002`, `HWE-TCS-001`.
- `ARCH-TCS-002`: **Status**: Approved *(target)*; paired `ITP-TCS-SWE2-001`; **Implements**: `REQ-TCS-SWE1-001`.
- `MOD-TCS-003`: **Status**: Approved *(target)*; paired `UTP-TCS-SWE3-001`, `UTP-TCS-TRQ-001`, `UTP-TCS-DIA-001`; **Implements**: `ARCH-TCS-002`.
- `MOD-TCS-CODE-004`: **Status**: Approved *(target)*; paired `UTP-TCS-SWE4-001`; **Implements**: `MOD-TCS-003`.

### 4.2 Paired Test Plan Matrix and `Implements`-Directive Guard

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-TCS-001`..`ATP-TCS-006` | `DOM-TCS-001`, `REQ-TCS-SYS1-001` | `REQ-TCS-FUN-*`, `REQ-TCS-PERF-*`, `REQ-TCS-SAF-001` | `**Status**: Approved` on `SYS.1` | Low-mu launch, split-mu, concurrent ABS/ESC/TCS, BEV regen handback pass |
| System | `STP-TCS-001`..`STP-TCS-010` | `HAZ-TCS-001`, `SYS-TCS-002`, `HWE-TCS-001` | `HAZ-TCS-001`, `SYS-TCS-002`, `HWE-TCS-001` | `**Status**: Approved` on `HWE` | HIL fault injection, FMEDA, FFI, EMC and supply transient pass |
| Integration | `ITP-TCS-001`..`ITP-TCS-008` | `REQ-TCS-SWE1-001`, `ARCH-TCS-002` | `REQ-TCS-SWE1-001`, `ARCH-TCS-002` | `**Status**: Approved` on `SWE.2` | E2E P04/P05, SecOC, UDS/DoIP, powertrain and modulator interfaces pass |
| Unit | `UTP-TCS-001`..`UTP-TCS-004` | `MOD-TCS-003`, `MOD-TCS-CODE-004` | `MOD-TCS-003`, `MOD-TCS-CODE-004` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, MC/DC on safety guards *(assumption: 100 % ASIL-D)* |

```mermaid
flowchart LR
  DOM["DOM TCS 001"] -->|"Implements"| S1["SYS 1 REQ TCS SYS1 001"]
  S1 -->|"Implements"| HAZ["HAZ HAZ TCS 001"]
  HAZ -->|"Implements"| S2["SYS 2 SYS TCS 002"]
  S2 -->|"Implements"| HW["HWE HWE TCS 001"]
  HW -->|"Implements"| SW1["SWE 1 REQ TCS SWE1 001"]
  SW1 -->|"Implements"| SW2["SWE 2 ARCH TCS 002"]
  SW2 -->|"Implements"| SW3["SWE 3 MOD TCS 003"]
  SW3 -->|"Implements"| SW4["SWE 4 MOD TCS CODE 004"]
  ATP["ATP TCS 001"] -.->|"Verifies"| S1
  STP["STP TCS 004"] -.->|"Verifies"| S2
  ITP["ITP TCS 005"] -.->|"Verifies"| SW2
  UTP["UTP TCS 001"] -.->|"Verifies"| SW4
```

### 4.3 Functional / Safety / Interface Chains

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-TCS-001` | Vehicle shall truncate drive torque and apply differential braking within the VDC stability envelope | `REQ-CH-FUN-002`, `REQ-TCS-FUN-001` | `ATP-TCS-001`, `ATP-TCS-002` |
| `SYS.2` | `SYS2-TCS-001` | Allocate slip estimation to `SWC-CH-TCS-SLIP`, torque truncation to `SWC-CH-TCS-TRQ` and guarded publication to `SWC-CH-TCS-DIA` | `REQ-CH-FUN-002` | `STP-TCS-SYS2-001` |
| `SWE.1` | `SWE1-TCS-001` | Compute drive-wheel slip lambda = (omega R - v_ref)/v_ref and torque-cut bound <= available drive torque | `REQ-TCS-FUN-001`, `REQ-TCS-IF-002` | `ITP-TCS-SWE1-001` |
| `SWE.3` | `SWE3-TCS-001` | Implement torque-first / brake-second arbitration, slew limiter and dual-inverted publication enable | `MOD-CH-001` | `UTP-TCS-TRQ-001` |
| `SWE.4` | `SWE4-TCS-001` | Saturated fixed-point arithmetic, static arrays, bounded CRC loop, guarded PDU publication | `REQ-TCS-SAF-003` | `UTP-TCS-SWE4-001` |

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `SYS1-TCS-SAF-001` | `SG-CH-02` prevent unintended yaw torque and unintended deceleration | ASIL-D / 20 ms *(illustrative)* | `REQ-CH-SAF-001`, `HAZ-CH-001` | `ATP-TCS-SYS1-001`, `STP-TCS-HAZ-001` |
| `SYS.2` | `SYS2-TCS-SAF-001` | TSR: independent monitor core, VDC priority, safe zero torque-cut release, FFI from QM tasks | ASIL-D / 20 ms *(illustrative)* | `REQ-TCS-SAF-001`, `REQ-TCS-SAF-004` | `STP-TCS-003`, `STP-TCS-006` |
| `SWE.1` | `SWE1-TCS-SAF-001` | SSR: E2E P04/P05, slip plausibility, torque-slew bound, powertrain timeout reaction | ASIL-D / 10 ms *(illustrative)* | `REQ-TCS-SAF-003`, `REQ-TCS-IF-003` | `ITP-TCS-003` |
| `SWE.3` | `SWE3-TCS-SAF-001` | Dual-inverted `enable`/`enable_inv`, independent monitor runnable, Dem and telltale drive | ASIL-D / 10 ms *(illustrative)* | `MOD-CH-001` | `UTP-TCS-DIA-001` |
| `SWE.4` | `SWE4-TCS-SAF-001` | Guarded publication only when `(enable == 0xA55A) && (enable_inv == 0x5AA5) && E2E_OK` | ASIL-D | `REQ-TCS-SAF-003` | `UTP-TCS-SWE4-001` |

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (WSS driver, CAN FD torque/brake interfaces) -> Microcontroller Drivers (CAN FD, SPI, ADC, GPT). Four ASIL-D SWCs derive directly from the D2 ancestor names.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    SLIP["SWC CH TCS SLIP drive wheel slip estimation"]
    TRQ["SWC CH TCS TRQ bounded torque truncation"]
    BRD["SWC CH TCS BRD residual differential braking"]
    DIA["SWC CH TCS DIA safety gate E2E diagnostics coding"]
  end
  subgraph RTE["RTE and VFB"]
    E2E["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM signed calibration and coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    WSSD["Wheel speed current mode driver"]
    CANFD["CAN FD chassis and powertrain driver"]
    IMUD["IMU and steering interface"]
  end
  DIA <--> E2E
  E2E <--> SECOC
  SECOC <--> VFB
  VFB <--> SLIP
  VFB <--> TRQ
  VFB <--> BRD
  VFB <--> DIA
  SLIP -->|"drive slip and wheel accel"| TRQ
  TRQ -->|"residual slip"| BRD
  TRQ -->|"raw torque cut request"| DIA
  BRD -->|"raw differential brake request"| DIA
  WSSD --> SLIP
  IMUD --> DIA
  CANFD <--> DIA
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> DIA
  WDG --> DIA
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-TCS-SLIP` | Drive-wheel slip ratio, wheel acceleration, reference speed and adhesion classification | `SWC-CH-TCS-SLIP` | ASIL-D | `Task_Slip` 10 ms (pulse ISR 1 ms) | 1.0 ms |
| `SWC-CH-TCS-TRQ` | Bounded torque truncation, slew limiting and regen-to-friction truncation coordination | `SWC-CH-TCS-TRQ` | ASIL-D | `Task_Trq` 10 ms | 1.2 ms |
| `SWC-CH-TCS-BRD` | Residual differential-brake demand within the ABS ceiling and VDC yaw envelope | `SWC-CH-TCS-BRD` | ASIL-D | `Task_Brd` 5–10 ms | 0.9 ms |
| `SWC-CH-TCS-DIA` | Independent safety gate with dual-inverted enable, E2E/SecOC, UDS/DoIP, Dem and signed variants | `SWC-CH-TCS-DIA` | ASIL-D / SEC | `Task_Mon` 10 ms on monitor core + event UDS | 0.8 ms |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-CH-TCS-SLIP` — Drive-Wheel Slip Estimation

**Purpose:** compute per-wheel slip ratio during propulsion, plausibilise driven-wheel acceleration against IMU longitudinal acceleration and classify low-adhesion launch conditions.

```mermaid
flowchart LR
  OMEGA["Four wheel omega and accel"] --> REF["Reference speed select high on nondriven wheels"]
  PT["Drive torque and regen status"] --> REF
  IMU["IMU longitudinal accel"] --> PLAUS["Accel plausibility check"]
  REF --> SLIP["Drive wheel slip lambda"]
  PLAUS --> SLIP
  SLIP --> MU["Adhesion and slip target map"]
  MU --> OUT["Port CH_TCS_Slip_1..4 and CH_TCS_SlipTarget"]
  PLAUS --> OUT2["Port CH_TCS_SensorState"]
```

```mermaid
flowchart TD
  START["10 ms slip runnable"] --> PLAUS{"Wheel speeds and IMU plausible"}
  PLAUS -->|"NO"| DEG["Set sensor degraded state"]
  PLAUS -->|"YES"| DRV{"Drive demand above zero"}
  DRV -->|"NO"| IDLE["Slip targets zero"]
  DRV -->|"YES"| SLIP{"Driven wheel slip above target"}
  SLIP -->|"NO"| CLEAR["Clear slip intervention"]
  SLIP -->|"YES"| EST["Estimate excess torque and residual slip"]
  EST --> OUT["Publish slip and excess torque to TRQ and BRD"]
  DEG --> SAFE["Publish degraded state to DIA"]
  CLEAR --> SAFE
  OUT --> SAFE
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_WSS_1..4`, `CH_IMU_Ax`, `CH_PT_TorqueActual` | rad/s, m/s², Nm | Internal VFB / E2E P04/P05 via `DIA` | 5–10 ms *(illustrative)* |
| Out | `CH_TCS_Slip_1..4`, `CH_TCS_SlipTarget`, `CH_TCS_SensorState` | ratio, ratio, bitfield | Internal ASIL-D VFB -> `TRQ` / `BRD` / `DIA` | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Slip` 10 ms *(illustrative)*, WCET 1.0 ms *(illustrative)*; calibration: driven-wheel slip target, wheel acceleration trigger, low-mu launcher map, IMU plausibility bounds; torque-cut and dwell thresholds are *(illustrative)* pending OEM dynamometer calibration.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Wheel-speed sensor open or short | Pulse timeout / current out of window | Exclude wheel, disable TCS, yellow telltale | `C0035`–`C0050`, `0x19` freeze frame |
| Drive-wheel slip misestimate | IMU vs wheel acceleration divergence | Inhibit torque truncation and differential brake | `C0055`, `U0121` *(illustrative)* |
| Powertrain torque status implausible | Torque actual vs demand divergence | Inhibit TCS, release prior torque cut | `U0293`, `0x19` |

### 6.2 `SWC-CH-TCS-TRQ` — Bounded Torque Truncation

**Purpose:** compute a non-negative `CH_TCS_TorqueCut` (Nm) bounded by available drive torque, apply a calibrated slew limit to avoid driveline shock and unintended yaw, and coordinate regen truncation on BEV variants.

```mermaid
flowchart LR
  SLIP["Drive slip and excess torque"] --> LIMIT["Bound by available torque and driver demand"]
  VDC["CH_VDC_TorqueLimit"] --> LIMIT
  REGEN["CH_PT_RegenAvail"] --> LIMIT
  LIMIT --> SLEW["Slew rate limiter"]
  SLEW --> RAW["Raw torque cut request to DIA"]
```

```mermaid
sequenceDiagram
  autonumber
  participant SLIP as SWC CH TCS SLIP
  participant TRQ as SWC CH TCS TRQ
  participant DIA as SWC CH TCS DIA
  participant VCU as ECU PT VCU
  participant BRD as SWC CH TCS BRD
  SLIP->>TRQ: Driven wheel slip above target and excess torque
  TRQ->>DIA: Query VDC torque limit and E2E status
  DIA-->>TRQ: Validated VDC limit and powertrain E2E OK
  TRQ->>TRQ: Clamp cut to available torque and apply slew limit
  TRQ->>DIA: Raw CH_TCS_TorqueCut request
  DIA->>VCU: Guarded E2E P05 torque cut request
  VCU-->>DIA: Achieved torque acknowledgement
  DIA-->>TRQ: Residual slip status
  Note over SLIP,VCU: Inject lost communication with powertrain
  DIA-->>TRQ: E2E timeout on powertrain PDU
  TRQ->>DIA: Zero torque cut request within 20 ms budget
  DIA->>VCU: Zero cut release driver demand
  DIA->>BRD: Release differential brake
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_TCS_Slip_1..4`, `CH_PT_TorqueAvail`, `CH_VDC_TorqueLimit`, `CH_PT_RegenAvail` | ratio, Nm, Nm, bool | Internal VFB / E2E P05 via `DIA` | 10 ms *(illustrative)* |
| Out | `CH_TCS_RawTorqueCut`, `CH_TCS_RegenInhibit` | Nm, bool | Internal VFB -> `DIA` | 10 ms *(illustrative)* |
| Out | `CH_TCS_TorqueCut`, `CH_TCS_Active` | Nm, bool | E2E P05 via `DIA` to powertrain | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Trq` 10 ms *(illustrative)*, WCET 1.2 ms *(illustrative)*; calibration: slip-to-torque gain, cut slew rate, regen-first vs friction-first blend map, powertrain acknowledgement timeout *(illustrative)*.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Stale torque-cut request | E2E counter/timeout or missing acknowledgement | Zero torque cut, release driver demand | `U0293`, `U0100`, `0x19` |
| Torque cut exceeds available torque | Clamp and monitor cross-check | Reject request, degrade TCS, yellow telltale | `C1A10` *(illustrative)* |
| Regen cut-out without friction replacement | `CH_PT_TorqueActual` vs demanded deceleration mismatch | Inhibit regen-first mode, full friction braking | `C1A11` *(illustrative)* |

### 6.3 `SWC-CH-TCS-BRD` — Differential Brake Arbitration

**Purpose:** request small individual-wheel differential braking only when residual slip remains after torque truncation, and only within the ABS slip ceiling and `ECU-CH-VDC` yaw envelope.

```mermaid
flowchart LR
  RES["Residual driven wheel slip"] --> YAW["VDC yaw error and ABS ceiling"]
  YAW --> CLIP["Clip differential pressure per wheel"]
  CLIP --> OUT["Port CH_TCS_BrakeDiff bar"]
```

```mermaid
flowchart TD
  EN["5 to 10 ms brake arbitration runnable"] --> ACT{"TCS active and torque cut applied"}
  ACT -->|"NO"| ZERO["Differential brake zero"]
  ACT -->|"YES"| ABS{"ABS full cycling active"}
  ABS -->|"YES"| YIELD["Yield to ABS slip ceiling no diff brake"]
  ABS -->|"NO"| YAW{"VDC yaw envelope valid"}
  YAW -->|"NO"| ZERO
  YAW -->|"YES"| RES{"Residual slip above threshold"}
  RES -->|"YES"| BRD["Compute bounded per wheel differential pressure"]
  RES -->|"NO"| ZERO
  BRD --> GATE["Request guarded enable from DIA"]
  ZERO --> GATE
  YIELD --> GATE
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_TCS_Slip_1..4`, `CH_TCS_RawTorqueCut`, `CH_VDC_YawErr`, `CH_ABS_Active` | ratio, Nm, deg/s, bool | Internal VFB / E2E P04 via `DIA` | 5–10 ms *(illustrative)* |
| Out | `CH_TCS_RawBrakeDiff_1..4` | bar | Internal VFB -> `DIA` | 5–10 ms *(illustrative)* |
| Out | `CH_TCS_BrakeDiff`, `CH_TCS_BrdActive` | bar, bool | E2E P05 to `ECU-CH-ESC` / `ECU-CH-EBCM` | 5–10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Brd` 5–10 ms *(illustrative)*, WCET 0.9 ms *(illustrative)*; calibration: residual slip threshold, maximum differential pressure, thermal derate above 105 C *(illustrative)*.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Differential brake conflicts with ABS ceiling | `CH_ABS_Active` assertion and monitor direction check | Release differential brake, ABS priority preserved | `C1A12` *(illustrative)* |
| Brake modulator E2E loss | AUTOSAR E2E verdict | Release differential brake, retain driver braking | `U0121`, `C1070`–`C1099` |

### 6.4 `SWC-CH-TCS-DIA` — Safety Gate, E2E, Diagnostics and Calibration

**Purpose:** run the independent monitor core, enforce dual-inverted publication enable, terminate E2E P04/P05 and SecOC checks, manage UDS/DoIP and Dem/FiM events, and hold signed calibration and variant coding.

```mermaid
flowchart LR
  SLIP["SLIP sensor state"] --> CHK["Independent plausibility and priority checks"]
  TRQ["TRQ raw cut request"] --> CHK
  BRD["BRD raw diff brake request"] --> CHK
  E2E["E2E P04 P05 and SecOC status"] --> CHK
  WDG["WdgM and lockstep status"] --> CHK
  CHK --> DEC{"All ASIL D gates pass"}
  DEC -->|"YES"| DUAL["Dual inverted enable words"]
  DEC -->|"NO"| SAFE["Zero torque cut release differential brake"]
  DUAL --> PUB["Guarded E2E protected publication"]
  SAFE --> WARN["Yellow telltale and Dem freeze frame"]
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester
  participant GW as DoIP gateway
  participant DIA as SWC CH TCS DIA
  participant MON as Monitor core
  participant NVM as NvM and HSM
  TST->>GW: UDS 0x22 read RXSWIN and slip coding signature
  GW->>DIA: Routed UDS request
  DIA->>NVM: Read signed RXSWIN DID
  DIA-->>TST: Positive response
  TST->>DIA: UDS 0x2E write slip target dataset
  DIA->>MON: Query TCS_ACTIVE and standstill
  MON-->>DIA: Inactive and standstill confirmed
  DIA->>NVM: Verify HSM signature and variant binding
  alt Signature valid and safing satisfied
    DIA->>NVM: Commit signed coding slot
    DIA-->>TST: 0x2E positive response
  else Signature invalid or TCS active
    DIA-->>TST: NRC 0x33 or 0x22
    DIA->>MON: Log integrity event
  end
  TST->>DIA: UDS 0x31 torque interface plausibility routine
  DIA->>MON: Execute guarded routine
  MON-->>DIA: Result and Dem freeze frame
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD PDUs from `WSS`, `IMU`, `SAS`, `PED`, `VCU`, `VDC`, `ESC` | AUTOSAR PDU, little-endian | E2E P04/P05 + SecOC MAC/freshness | 2–10 ms *(illustrative)* |
| In | UDS `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` | ISO 14229-1 | `0x27`/`0x29` auth + safing interlock | Event |
| Out | `CH_TCS_Enable`, `CH_TCS_EnableInv`, `CH_TCS_SafeState` | 0xA55A / 0x5AA5, enum | Dual-inverted storage + hardware monitor | 10 ms *(illustrative)* |
| Out | `CH_TCS_TorqueCut`, `CH_TCS_BrakeDiff`, `CH_TCS_WarningLamp`, `CH_RXSWIN` | Nm, bar, bool, string | E2E P05 + Dem / gateway | 10 ms / on request |

**Scheduling & calibration:** `Task_Mon` 10 ms on monitor core *(illustrative)*, WCET 0.8 ms *(illustrative)*; E2E MaxDeltaCounter per PDU *(illustrative)*; watchdog window 10–20 ms *(illustrative)*; OTA activation blocked while `TCS_ACTIVE` (`REQ-TCS-SEC-004`).

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Monitor core / lockstep mismatch | Hardware lockstep and WdgM | Reset, zero torque cut and diff brake, yellow telltale | `B1342` |
| E2E or SecOC integrity violation | E2E / SecOC verdict | Discard PDU, release torque cut, cancel external request | `U0100`, `U0293`, `U1A00` *(illustrative)* |
| Unsigned calibration / coding | HSM signature at boot | Refuse TCS publication, driver demand unchanged | `U0300`, NRC `0x33` / `0x22` |

---

## 7. Operating Modes and End-to-End Fault Injection

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARMED: Self test and wheel plus powertrain E2E healthy
  INIT --> DEGRADED: Self test failure
  ARMED --> IDLE: Driver propulsion demand present
  IDLE --> TRUNCATE: Drive wheel slip above target
  TRUNCATE --> DIFF_BRAKE: Residual slip after torque truncation
  DIFF_BRAKE --> TRUNCATE: Residual slip cleared
  TRUNCATE --> IDLE: Slip cleared and torque restored
  ARMED --> YIELD_ESC: ABS or ESC yaw priority active
  YIELD_ESC --> IDLE: Stability condition resolved
  ARMED --> DEGRADED: Single sensor or powertrain plausibility fault
  DEGRADED --> IDLE: Yellow telltale on and TCS inhibited
  DEGRADED --> SAFE_RELEASE: Second fault or monitor mismatch
  TRUNCATE --> SAFE_RELEASE: Monitor gate denied
  SAFE_RELEASE --> SERVICE: Fault latched and workshop repair
  SERVICE --> INIT: Authenticated repair and ignition cycle
```

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant WSS as SWC CH TCS SLIP
  participant TRQ as SWC CH TCS TRQ
  participant BRD as SWC CH TCS BRD
  participant DIA as SWC CH TCS DIA
  participant VCU as ECU PT VCU
  participant ESC as ECU CH ESC
  DRV->>WSS: Demand full acceleration on low mu
  WSS->>TRQ: Driven wheel slip above target
  TRQ->>BRD: Excess torque and residual slip estimate
  TRQ->>DIA: Raw bounded torque cut request
  DIA->>VCU: Guarded E2E P05 CH_TCS_TorqueCut
  BRD->>DIA: Raw differential brake request
  DIA->>ESC: Guarded E2E P05 CH_TCS_BrakeDiff
  Note over WSS,ESC: Inject powertrain PDU E2E timeout and ESC yaw priority conflict
  DIA-->>TRQ: E2E FAIL and VDC yaw override
  TRQ->>DIA: Zero torque cut request within 20 ms budget
  BRD->>DIA: Release differential brake
  DIA->>VCU: Zero cut release full driver torque
  DIA->>ESC: Differential brake zero
  DIA-->>DRV: Yellow TCS telltale and Dem freeze frame
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`TCS_TrqGate`):** ports `SlipTargetRatio`, `SlipActual[4]`, `TorqueAvail`, `VdcTorqueLimit`, `E2EStatus`, `MonitorEnable`; runnable `RE_TcsTrqGate_10ms`; internal data `uint16 enable_word`, `uint16 enable_inv_word`, `sint16 last_cut_nm`; return codes `TCS_OK (0)`, `TCS_NOT_OK (1)`, `TCS_DEGRADED (2)`; error handling = zero published torque cut, clear both enable words, report Dem event.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, slew limiting and dual-inverted safety storage:

```c
#include "E2E.h"
#include "Dem.h"
#include "Tcs_Types.h"

#define TCS_ENABLE_MAGIC    (0xA55AU)
#define TCS_ENABLE_INVERSE  (0x5AA5U)
#define TCS_NOT_OK          (1U)
#define TCS_DEGRADED        (2U)
#define TCS_OK              (0U)

static uint16 Tcs_EnableWord;
static uint16 Tcs_EnableInvWord;
static sint16 Tcs_LastCutNm;

static void Tcs_ReleaseTorqueCut(void)
{
    Tcs_EnableWord = 0U;
    Tcs_EnableInvWord = 0xFFFFU;
    Tcs_LastCutNm = 0;
}

uint8 Tcs_TrqGate_10ms(sint16 torque_avail_nm,
                       sint16 vdc_limit_nm,
                       sint16 raw_cut_nm,
                       uint16 e2e_status,
                       sint16 *pub_cut_nm)
{
    sint16 bound;
    sint16 slew_cut;

    if ((pub_cut_nm == NULL_PTR) || (e2e_status != E2E_OK)) {
        Tcs_ReleaseTorqueCut();
        Dem_ReportErrorStatus(DEM_EVENT_TCS_E2E, DEM_EVENT_STATUS_FAILED);
        return TCS_NOT_OK;
    }
    if ((torque_avail_nm < 0) || (vdc_limit_nm < 0) || (raw_cut_nm < 0)) {
        Tcs_ReleaseTorqueCut();
        Dem_ReportErrorStatus(DEM_EVENT_TCS_PLAUS, DEM_EVENT_STATUS_FAILED);
        return TCS_DEGRADED;
    }
    bound = (torque_avail_nm < vdc_limit_nm) ? torque_avail_nm : vdc_limit_nm;
    slew_cut = raw_cut_nm;
    if (slew_cut > TCS_MAX_CUT_NM) {
        slew_cut = TCS_MAX_CUT_NM;
    }
    if ((slew_cut - Tcs_LastCutNm) > TCS_SLEW_STEP_NM) {
        slew_cut = (sint16)(Tcs_LastCutNm + TCS_SLEW_STEP_NM);
    }
    if (slew_cut > bound) {
        slew_cut = bound;
    }
    if ((Tcs_EnableWord != TCS_ENABLE_MAGIC) ||
        (Tcs_EnableInvWord != TCS_ENABLE_INVERSE)) {
        slew_cut = 0;
    }
    Tcs_LastCutNm = slew_cut;
    *pub_cut_nm = slew_cut;
    return TCS_OK;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **TCS is a functional allocation, not a mandated standalone box.** Production passenger cars merge ABS/TCS/ESC/HSA into one electronic brake control module (`ECU-CH-EBCM`) and coordinate drive torque with the powertrain controller over CAN FD ([D2 web evidence §4 G1](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). `ECU-CH-TCS` remains the authoritative V-Model owner of traction-control safety goals, requirements and DTCs.
- **Regulatory hooks are ESC clauses, not a standalone TCS homologation annex.** UN R13-H §2.25.5 includes propulsion-torque modification in the ESC definition, and Annex 9 Part A 2.3 plus FMVSS 126 S5.1.3 require ESC to remain activatable while TCS is active ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), [eCFR 49 CFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26). TCS requests must therefore never override ABS or ESC stability authority.
- **FFI/ASIL decomposition caveat (`G8`).** A QM/ASIL-B powertrain torque consumer plus an ASIL-D traction supervisor on shared compute cannot claim `C(D)+A(D)` or `B(D)+B(D)` unless ISO 26262-9:2018 Table 1 independence and Clause 7 dependent-failure analysis are proven; otherwise the full original ASIL is inherited ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26). E2E detection-only profiles also require consumer timeout and MaxDeltaCounter reactions ([AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26).
- **The 20 ms FTTI is a domain assumption, not a HARA result.** FTTI must be derived per safety goal for unintended deceleration and yaw torque, covering detection, arbitration, powertrain torque response and FDTI/FRTI allocation (D2 gap `G11`).
- **SOTIF belongs to the request boundary, not the slip estimator alone.** False-positive ADS torque truncation or low-confidence ODD conditions are addressed under ISO 21448:2022 with scenario and triggering-condition evidence ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26).

## References

1. UN Regulation No. 13-H — consolidated 2015 text (§2.25.5 propulsion-torque modification; Annex 9 Part A 2.1, 2.3 ESC concurrent with ABS/TCS) — [EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29) — accessed 2026-12-26.
2. UN Regulation No. 13-H, 02 series of amendments (EU 2026/502, Annex 6 ABS and Annex 9 Part A ESC) — [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) — accessed 2026-12-26.
3. US eCFR 49 CFR 571.126 — Standard No. 126; Electronic stability control systems for light vehicles (S5.1.3 activatable with ABS/TCS active) — [ecfr.gov](https://www.ecfr.gov/current/title-49/section-571.126) — accessed 2026-12-26.
4. ISO 26262-5:2018 — Hardware-level development and random hardware failure targets — [iso.org](https://www.iso.org/standard/68387.html) — accessed 2026-12-26.
5. ISO 26262-9:2018 — ASIL decomposition Table 1, coexistence Clause 6 and dependent failures Clause 7 — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
7. AUTOSAR FO R24-11 — E2E Protocol Specification (Profile 4 / Profile 5) — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); AUTOSAR FO Security Overview — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
8. ISO/SAE 21434:2021 — [iso.org](https://www.iso.org/standard/70918.html); UN R155 / UN R156 — [unece.org vehicle regulations](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
9. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, item-level safety goals and per-goal FTTI / FDTI / FRTI are not public: ASIL-D classification, 20 ms FTTI and any `B(D)+B(D)` decomposition across TCS and powertrain channels are *(illustrative)* / *(assumption)* pending sign-off and DFA.
- All DTC hex families, E2E Data IDs, SecOC freshness values, slip targets, torque-cut slew step, regen-first blend map, powertrain timeout and power/thermal budgets are *(illustrative)* / *(assumption)*.
- Exact P04 vs P05 profile assignment per CAN FD PDU, powertrain torque-acknowledgement contract, `ECU-CH-VDC` yaw priority arbitration and `ECU-CH-EBCM` merge trace boundaries require D2/D1 integration agreement.

